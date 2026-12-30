import { useRef, useState } from 'react';
import {
    Map,
    MapMarker,
    ZoomControl,
    MapTypeControl,
    useKakaoLoader,
    Circle,
    CustomOverlayMap,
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
    ListItemText,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Divider,
    Chip,
    CircularProgress
} from '@mui/material';

import MyLocationIcon from '@mui/icons-material/MyLocation';
import SearchIcon from '@mui/icons-material/Search';

import useGeolocation from '../hooks/useGeolocation';

function KakaoMap() {

    const [loading, error] = useKakaoLoader({
        appkey: import.meta.env.VITE_KAKAO_MAP_KEY,
        libraries: ["services"]
    });

    // 카카오 맵 장소 검색
    const [keyword, setKeyword] = useState("");
    const [places, setPlaces] = useState([]);
    const [selectedPlace, setSelectedPlace] = useState(null);

    // db 주변 맛집 검색
    const [nearbyFeeds, setNearbyFeeds] = useState([]);
    const [selectedFeed, setSelectedFeed] = useState(null);
    const [radius, setRadius] = useState(1);
    const [searchPosition, setSearchPosition] = useState(null);
    const [feedLoading, setFeedLoading] = useState(false);


    const {location, error:locationError, loading:locationLoading, getCurrentPosition} = useGeolocation();

    const mapRef = useRef(null);
    const requestId = useRef(0);

    // 지도의 초기 중심 좌표
    const [center, setCenter] = useState({
        lat: 37.5665,
        lng: 126.9780
    });


    const handleMyLocation = async () => {
        try{
            const coords = await getCurrentPosition({
                enableHighAccuracy: true,
                timeout: 10 * 1000,
                maximumAge: 0
            });

            const lat = coords.latitude;
            const lng = coords.longitude;

            setCenter({
                lat:lat,
                lng:lng
            });

            if(mapRef.current){
                mapRef.current.setLevel(3);
                mapRef.current.panTo(
                    new window.kakao.maps.LatLng(lat,lng)
                );
            }

            console.log(lat, lng);
        }catch(err){
            console.log(err);
            alert("현재 위치 정보를 가져올 수 없습니다");
        }
    };

    const searchNearbyFeeds = async (lat, lng, searchRadius = radius) => {

        const id = ++requestId.current;

        setFeedLoading(true);
        setSelectedFeed(null);
        setNearbyFeeds([]);

        setSearchPosition({
            lat: lat,
            lng: lng
        });

        try {

            const params = new URLSearchParams({
                lat: lat,
                lng: lng,
                radius: searchRadius
            });

            const res = await fetch(
                `${import.meta.env.VITE_SERVER_URL}/feed/nearby?${params}`
            );

            if (!res.ok) {
                throw new Error("주변 맛집 조회 실패");
            }

            const json = await res.json();

            if (id !== requestId.current) return;

            if (json.success) {
                setNearbyFeeds(json.feedList || []);
                console.log("주변 맛집:", json.feedList);
            } else {
                setNearbyFeeds([]);
            }

        } catch (err) {

            if (id !== requestId.current) return;

            console.error(err);
            setNearbyFeeds([]);
            alert("맛집 조회에 실패하였습니다.");

        } finally {

            if (id === requestId.current) {
                setFeedLoading(false);
            }

        }
    };

    const searchPlace = () => {
        if (keyword.trim() == "") {
            alert("검색어를 입력해주세요");
            return;
        }

        const ps = new window.kakao.maps.services.Places();
        ps.keywordSearch(keyword, (data, status) => {
            if (status === window.kakao.maps.services.Status.OK) {
                console.log(data);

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

        searchNearbyFeeds(Number(place.y), Number(place.x));

        console.log(`선택한 장소:`, place);
    };

    // 지도 클릭 이벤트
    const handleMapClick = (map, mouseEvent) => {

        const latlng = mouseEvent.latLng;

        const lat = latlng.getLat();
        const lng = latlng.getLng();

        setSelectedPlace(null);

        setCenter({
            lat: lat,
            lng: lng
        });

        //console.log("위도 =>", lat);
        //console.log("경도 =>", lng);
        searchNearbyFeeds(lat, lng);
    };

    const handleSelectFeed = feed => {
        setSelectedFeed(feed);

        const lat = Number(feed.LAT);
        const lng = Number(feed.LNG);

        setCenter({
            lat: lat,
            lng: lng
        });

        if (mapRef.current) {
            mapRef.current.panTo(
                new window.kakao.maps.LatLng(lat, lng)
            );
        }
    };

    const handleRadiusChange = e => {
        const newRadius = Number(e.target.value);
        setRadius(newRadius);
        if (searchPosition) {
            searchNearbyFeeds(searchPosition.lat, searchPosition.lng, newRadius);
        }
    };

    const formatDistance = distance => {
        const value = Number(distance);
        if (value < 1) {
            return `${Math.round(value * 1000)}m`;
        }

        return `${value.toFixed(2)}km`;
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
                    주변 맛집 검색
                </Typography>


                {/* 검색 영역 */}
                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                >

                    <TextField
                        fullWidth
                        label="장소 검색"
                        placeholder="음식점, 카페 검색"
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        onKeyDown={e => {

                            if (
                                e.key === "Enter" &&
                                !e.nativeEvent.isComposing
                            ) {
                                searchPlace();
                            }

                        }}
                    />

                    <Button
                        variant="contained"
                        color="success"
                        startIcon={<MyLocationIcon />}
                        onClick={handleMyLocation}
                        disabled={locationLoading}
                        sx={{ minWidth: 120 }}
                    >
                        {locationLoading ? "조회 중.." : "내 위치"}
                    </Button>

                    <Button
                        variant="contained"
                        startIcon={<SearchIcon />}
                        onClick={searchPlace}
                        sx={{ minWidth: 100 }}
                    >
                        검색
                    </Button>

                    <FormControl sx={{ minWidth: 120 }}>

                        <InputLabel id="radius-label">
                            검색 반경
                        </InputLabel>

                        <Select
                            labelId="radius-label"
                            label="검색 반경"
                            value={radius}
                            onChange={handleRadiusChange}
                        >

                            <MenuItem value={0.5}>500m</MenuItem>
                            <MenuItem value={1}>1km</MenuItem>
                            <MenuItem value={2}>2km</MenuItem>
                            <MenuItem value={3}>3km</MenuItem>
                            <MenuItem value={5}>5km</MenuItem>

                        </Select>

                    </FormControl>

                </Stack>


                <Stack
                    direction={{ xs: "column", md: "row" }}
                    spacing={2}
                >

                    {/* 왼쪽 검색 결과 영역 */}
                    <Box
                        sx={{
                            width: { xs: "100%", md: 300 },
                            height: 500,
                            overflow: "auto",
                            border: "1px solid #ddd",
                            borderRadius: 2,
                            flexShrink: 0
                        }}
                    >

                        <Typography
                            fontWeight={700}
                            sx={{ p: 2 }}
                        >
                            장소 검색 결과 ({places.length})
                        </Typography>

                        <Divider />

                        <List>

                            {places.map(place => (

                                <ListItemButton
                                    key={place.id}
                                    selected={
                                        selectedPlace?.id === place.id
                                    }
                                    onClick={() =>
                                        handleSelectPlace(place)
                                    }
                                >

                                    <ListItemText
                                        primary={place.place_name}
                                        secondary={
                                            place.road_address_name ||
                                            place.address_name
                                        }
                                    />

                                </ListItemButton>

                            ))}

                        </List>

                        <Divider />

                        <Typography
                            fontWeight={700}
                            sx={{ p: 2 }}
                        >
                            주변 맛집 리뷰 ({nearbyFeeds.length})
                        </Typography>

                        {feedLoading && (

                            <Box sx={{ textAlign: "center", p: 2 }}>
                                <CircularProgress size={24} />
                            </Box>

                        )}

                        {!feedLoading &&
                            searchPosition &&
                            nearbyFeeds.length === 0 && (

                                <Typography
                                    color="text.secondary"
                                    sx={{ p: 2 }}
                                >
                                    주변에 등록된 맛집이 없습니다.
                                </Typography>

                            )}

                        <List>

                            {nearbyFeeds.map(feed => (

                                <ListItemButton
                                    key={feed.ID}
                                    selected={
                                        selectedFeed?.ID === feed.ID
                                    }
                                    onClick={() =>
                                        handleSelectFeed(feed)
                                    }
                                >

                                    <ListItemText
                                        primary={feed.TITLE}
                                        secondary={
                                            feed.ROAD_ADDR ||
                                            feed.ADDR ||
                                            "주소 정보 없음"
                                        }
                                    />

                                    <Chip
                                        label={
                                            formatDistance(feed.DISTANCE)
                                        }
                                        size="small"
                                        color="success"
                                        sx={{ ml: 1 }}
                                    />

                                </ListItemButton>

                            ))}

                        </List>

                    </Box>


                    {/* 오른쪽 지도 영역 */}
                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            width: "100%",
                            height: 500,
                            borderRadius: 2,
                            overflow: "hidden"
                        }}
                    >

                        <Map
                            ref={mapRef}
                            center={center}
                            style={{
                                width: "100%",
                                height: "500px"
                            }}
                            level={5}
                            onClick={handleMapClick}
                        >

                            {/* 카카오 장소 검색 마커 */}
                            {places.map(place => (

                                <MapMarker
                                    key={`place-${place.id}`}
                                    position={{
                                        lat: Number(place.y),
                                        lng: Number(place.x)
                                    }}
                                    clickable={true}
                                    onClick={() =>
                                        handleSelectPlace(place)
                                    }
                                >

                                    {selectedPlace?.id === place.id && (

                                        <div style={{ padding: "8px" }}>
                                            {place.place_name}
                                        </div>

                                    )}

                                </MapMarker>

                            ))}


                            {/* 주변 맛집 검색 반경 */}
                            {searchPosition && (

                                <Circle
                                    center={searchPosition}
                                    radius={radius * 1000}
                                    strokeWeight={2}
                                    strokeColor="#1976d2"
                                    strokeOpacity={0.8}
                                    strokeStyle="dashed"
                                    fillColor="#1976d2"
                                    fillOpacity={0.12}
                                />

                            )}


                            {/* DB 맛집 마커 */}
                            {nearbyFeeds.map(feed => (

                                <CustomOverlayMap
                                    key={`feed-${feed.ID}`}
                                    position={{
                                        lat: Number(feed.LAT),
                                        lng: Number(feed.LNG)
                                    }}
                                    yAnchor={1}
                                    zIndex={5}
                                >

                                    <Box
                                        component="button"
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();

                                            handleSelectFeed(feed);
                                        }}
                                        sx={{
                                            px: 1.5,
                                            py: 0.8,
                                            bgcolor:
                                                selectedFeed?.ID === feed.ID
                                                    ? "#e65100"
                                                    : "#2e7d32",
                                            color: "#fff",
                                            borderRadius: 2,
                                            border: "2px solid white",
                                            boxShadow: 3,
                                            fontWeight: 700,
                                            cursor: "pointer",
                                            whiteSpace: "nowrap"
                                        }}
                                    >
                                        🍴 {feed.TITLE}
                                    </Box>

                                </CustomOverlayMap>

                            ))}


                            <ZoomControl
                                position={
                                    window.kakao.maps.ControlPosition.RIGHT
                                }
                            />

                        </Map>

                    </Box>

                </Stack>


                {/* 선택한 카카오 장소 정보 */}
                {selectedPlace && (

                    <Box
                        sx={{
                            p: 2,
                            bgcolor: "grey.100",
                            borderRadius: 2
                        }}
                    >

                        <Typography variant="h6">
                            {selectedPlace.place_name}
                        </Typography>

                        <Typography>
                            주소: {
                                selectedPlace.road_address_name ||
                                selectedPlace.address_name
                            }
                        </Typography>

                        <Typography>
                            전화번호: {selectedPlace.phone || "없음"}
                        </Typography>

                        <Typography>
                            위도: {selectedPlace.y}
                        </Typography>

                        <Typography>
                            경도: {selectedPlace.x}
                        </Typography>

                    </Box>

                )}


                {/* 선택한 DB 맛집 리뷰 정보 */}
                {selectedFeed && (

                    <Box
                        sx={{
                            p: 3,
                            border: "1px solid #ddd",
                            borderRadius: 2
                        }}
                    >

                        <Stack spacing={1}>

                            <Typography
                                variant="h6"
                                fontWeight={700}
                            >
                                {selectedFeed.TITLE}
                            </Typography>

                            <Typography color="text.secondary">
                                작성자: {selectedFeed.USERID}
                            </Typography>

                            <Typography>
                                {selectedFeed.CONTENT}
                            </Typography>

                            <Typography>
                                주소: {
                                    selectedFeed.ROAD_ADDR ||
                                    selectedFeed.ADDR ||
                                    "주소 정보 없음"
                                }
                            </Typography>

                            <Typography color="success.main">
                                검색 위치에서 {
                                    formatDistance(
                                        selectedFeed.DISTANCE
                                    )
                                }
                            </Typography>

                        </Stack>

                    </Box>

                )}

            </Stack>

        </Container>

    );
}

export default KakaoMap;