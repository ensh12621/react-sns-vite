import { useRef, useState } from 'react';
import {
    Map,
    MapMarker,
    ZoomControl,
    MapTypeControl,
    useKakaoLoader
} from 'react-kakao-maps-sdk';

import {
    Container,
    Typography,
    Box,
    Stack,
    TextField,
    Button,
    List,
    ListItemButton,
    ListItemText
} from '@mui/material';

function KakaoMap() {

    const [loading, error] = useKakaoLoader({
        appkey: import.meta.env.VITE_KAKAO_MAP_KEY,
        libraries: ["services"]
    });

    const [keyword, setKeyword] = useState("");
    const [places, setPlaces] = useState([]);
    const [selectedPlace, setSelectedPlace] = useState(null);

    const mapRef = useRef(null);



    // 지도의 초기 중심 좌표
    const [center, setCenter] = useState({
        lat: 37.5665,
        lng: 126.9780
    });


    const searchPlace = () => {
        if (keyword.trim() == "") {
            alert("검색어를 입력해주세요");
            return;
        }

        const ps = new window.kakao.maps.services.Places();
        ps.keywordSearch(keyword, (data, status) => {
            if (status === window.kakao.maps.services.Status.OK) {
                console.log(`검색결과: ${data}`);

                setPlaces(data);
                setSelectedPlace(null);

                const bounds = new window.kakao.maps.LatLngBounds();

                data.forEach(place => {
                    bounds.extend(
                        new window.kakao.maps.LatLng(
                            Number(place.y),
                            Number(place.x)
                        )
                    );
                });

                if (mapRef.current) {
                    mapRef.current.setBounds(bounds);
                }
            } else if (status === window.kakao.maps.services.Status.ZERO_RESULT) {
                setPlaces([]);
                setSelectedPlace(null);
                alert("검색 결과가 없습니다.");

            } else {
                alert("검색 오류가 발생하였습니다.");
            }
        });
    };

    const handleSelectPlace = place => {
        setSelectedPlace(place);

        setCenter({
            lat: Number(place.y),
            lng: Number(place.x)
        });

        if (mapRef.current) {
            mapRef.current.setLevel(3);
            mapRef.current.panTo(
                new window.kakao.maps.LatLng(
                    Number(place.y),
                    Number(place.x)
                )
            );
        }

        console.log(`선택한 장소: ${place}`);

        if (error) {
            return <Typography>지도 로딩 실패..</Typography>;
        }

        if (loading) {
            return <Typography>지도 로딩 중..</Typography>
        }
    };

    // 지도 클릭 이벤트
    const handleMapClick = (map, mouseEvent) => {

        const latlng = mouseEvent.latLng;

        const lat = latlng.getLat();
        const lng = latlng.getLng();

        setCenter({
            lat: lat,
            lng: lng
        });

        console.log("위도 =>", lat);
        console.log("경도 =>", lng);
    };

    if (error) {
        return <Typography>지도 로딩에 실패했습니다.</Typography>;
    }

    if (loading) {
        return <Typography>지도를 불러오는 중입니다.</Typography>;
    }

    return (
        <Container maxWidth="lg">

            <Stack spacing={2}>

                <Typography variant="h4" fontWeight={700}>
                    장소 검색
                </Typography>

                <Stack direction="row" spacing={1}>

                    <TextField
                        fullWidth
                        label="장소 검색"
                        placeholder='음식점, 카페 검색'
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                searchPlace();
                            }
                        }}
                    />

                    <Button
                        variant="contained"
                        onClick={searchPlace}
                        sx={{ minWidth: 90 }}>
                        검색
                    </Button>
                </Stack>

                <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                    <Box
                        sx={{
                            width: { xs: "100%", md: 300 },
                            height: 500,
                            overflow: "auto",
                            border: "1px solid #ddd",
                            height:500,
                            borderRadius: 2,
                            flexShrink: 0
                        }}>

                        <List>
                            {places.map(place => (
                                <ListItemButton
                                    key={place.id}
                                    selected={selectedPlace?.id === place.id}
                                    onClick={() => handleSelectPlace(place)}>

                                    <ListItemText
                                        primary={place.place_name}
                                        secondary={place.road_address_name || place.address_name}
                                        />

                                </ListItemButton>
                            ))}
                        </List>

                    </Box>

                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            width:"100%",
                            height:500,
                            borderRadius: 2,
                            overflow: "hidden"
                        }}>

                        <Map
                            ref={mapRef}
                            center={center}
                            style={{
                                width: "100%",
                                height: "500px"
                            }}
                            level={3}
                        >
                            {places.map(place => (
                                <MapMarker
                                    key={place.id}
                                    position={{
                                        lat: Number(place.y),
                                        lng: Number(place.x)
                                    }}
                                    onClick={() => handleSelectPlace(place)}
                                >
                                    {selectedPlace?.id === place.id && (
                                        <div style={{ padding: "8px" }}>
                                            {place.place_name}
                                        </div>
                                    )}
                                </MapMarker>
                            ))}

                            <ZoomControl
                                position={
                                    window.kakao.maps.ControlPosition.RIGHT
                                } />

                        </Map>
                    </Box>

                </Stack>

                {selectedPlace && (
                    <Box
                        sx={{
                            p: 2,
                            bgColor: "grey.100",
                            borderRadius: 2
                        }}
                    >
                        <Typography variant='h6'>
                            {selectedPlace.place_name}
                        </Typography>

                        <Typography>
                            주소: {
                                selectedPlace.road_address_name || selectedPlace.address_name
                            }
                        </Typography>

                        <Typography>
                            전화번호: {selectedPlace.phone}
                        </Typography>
                        <Typography>
                            위도: {selectedPlace.y}
                        </Typography>
                        <Typography>
                            경도: {selectedPlace.x}
                        </Typography>

                    </Box>
                )}

            </Stack>

        </Container>
    );
}

export default KakaoMap;