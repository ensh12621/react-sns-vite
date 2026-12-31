import { useRef, useState } from 'react';

import {
    Map,
    MapMarker,
    ZoomControl,
    useKakaoLoader,
    Circle,
    CustomOverlayMap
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

import { jwtDecode } from "jwt-decode";

import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import MyLocationIcon from '@mui/icons-material/MyLocation';
import SearchIcon from '@mui/icons-material/Search';

import FeedDetailDialog from "./FeedDetailDialog";

import useGeolocation from '../hooks/useGeolocation';


function KakaoMap() {

    // ========================================
    // 1. 기본 변수 및 카카오맵 설정
    // ========================================

    const serverUrl = import.meta.env.VITE_SERVER_URL;

    const [loading, error] = useKakaoLoader({
        appkey: import.meta.env.VITE_KAKAO_MAP_KEY,
        libraries: ["services"]
    });


    // ========================================
    // 2. 카카오맵 장소 검색 State
    // ========================================

    const [keyword, setKeyword] = useState("");

    const [places, setPlaces] = useState([]);

    const [selectedPlace, setSelectedPlace] = useState(null);


    // ========================================
    // 3. DB 주변 맛집 검색 State
    // ========================================

    const [nearbyFeeds, setNearbyFeeds] = useState([]);

    const [selectedFeed, setSelectedFeed] = useState(null);

    // 상세 다이얼로그에서 사용할 게시물
    const [detailFeed, setDetailFeed] = useState(null);

    // 검색 반경
    const [radius, setRadius] = useState(1);

    // 검색 기준 위치
    const [searchPosition, setSearchPosition] = useState(null);

    // 주변 맛집 조회 로딩 여부
    const [feedLoading, setFeedLoading] = useState(false);


    // ========================================
    // 4. 현재 위치 조회
    // ========================================

    const {
        loading: locationLoading,
        getCurrentPosition
    } = useGeolocation();


    // ========================================
    // 5. 지도 Ref 및 초기 좌표
    // ========================================

    const mapRef = useRef(null);

    const requestId = useRef(0);

    const [center, setCenter] = useState({
        lat: 37.5665,
        lng: 126.9780
    });


    // ========================================
    // 6. 로그인한 사용자 정보 가져오기
    // ========================================

    const detailToken = localStorage.getItem("token");

    let detailLoginUserId = null;

    try {

        detailLoginUserId = detailToken
            ? jwtDecode(detailToken).userId
            : null;

    } catch (error) {

        console.error("토큰 디코딩 오류:", error);

    }


    // ========================================
    // 7. 내 위치 찾기
    // ========================================

    const handleMyLocation = async () => {

        try {

            const coords = await getCurrentPosition({
                enableHighAccuracy: true,
                timeout: 10 * 1000,
                maximumAge: 0
            });

            const lat = coords.latitude;
            const lng = coords.longitude;

            setCenter({
                lat: lat,
                lng: lng
            });

            if (mapRef.current) {

                mapRef.current.setLevel(3);

                mapRef.current.panTo(
                    new window.kakao.maps.LatLng(lat, lng)
                );

            }

            console.log(lat, lng);

        } catch (err) {

            console.error(err);

            alert("현재 위치 정보를 가져올 수 없습니다.");

        }

    };


    // ========================================
    // 8. DB 주변 맛집 게시물 조회
    // ========================================

    const searchNearbyFeeds = async (
        lat,
        lng,
        searchRadius = radius
    ) => {

        const id = ++requestId.current;

        setFeedLoading(true);

        setSelectedFeed(null);

        setNearbyFeeds([]);

        // 새로운 검색 시 상세 다이얼로그 초기화
        setDetailFeed(null);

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
                `${serverUrl}/feed/nearby?${params}`
            );

            if (!res.ok) {

                throw new Error("주변 맛집 조회 실패");

            }

            const json = await res.json();

            // 이전 요청의 결과가 뒤늦게 도착한 경우 무시
            if (id !== requestId.current) {

                return;

            }

            if (json.success) {

                setNearbyFeeds(json.feedList || []);

                console.log("주변 맛집:", json.feedList);

            } else {

                setNearbyFeeds([]);

            }

        } catch (err) {

            if (id !== requestId.current) {

                return;

            }

            console.error(err);

            setNearbyFeeds([]);

            alert("맛집 조회에 실패하였습니다.");

        } finally {

            if (id === requestId.current) {

                setFeedLoading(false);

            }

        }

    };


    // ========================================
    // 9. 카카오 장소 검색
    // ========================================

    const searchPlace = () => {

        if (keyword.trim() === "") {

            alert("검색어를 입력해주세요.");

            return;

        }

        const ps = new window.kakao.maps.services.Places();

        ps.keywordSearch(keyword, (data, status) => {

            if (
                status === window.kakao.maps.services.Status.OK
            ) {

                console.log(data);

                setPlaces(data);

                setSelectedPlace(null);

                const bounds =
                    new window.kakao.maps.LatLngBounds();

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

            } else if (
                status ===
                window.kakao.maps.services.Status.ZERO_RESULT
            ) {

                setPlaces([]);

                setSelectedPlace(null);

                alert("검색 결과가 없습니다.");

            } else {

                alert("검색 오류가 발생하였습니다.");

            }

        });

    };


    // ========================================
    // 10. 검색한 카카오 장소 선택
    // ========================================

    const handleSelectPlace = place => {

        setSelectedPlace(place);

        const lat = Number(place.y);

        const lng = Number(place.x);

        setCenter({
            lat: lat,
            lng: lng
        });

        if (mapRef.current) {

            mapRef.current.setLevel(3);

            mapRef.current.panTo(

                new window.kakao.maps.LatLng(lat, lng)

            );

        }

        // 선택한 장소 기준 주변 맛집 조회
        searchNearbyFeeds(lat, lng);

        console.log("선택한 장소:", place);

    };


    // ========================================
    // 11. 지도 클릭 이벤트
    // ========================================

    const handleMapClick = (map, mouseEvent) => {

        const latlng = mouseEvent.latLng;

        const lat = latlng.getLat();

        const lng = latlng.getLng();

        setSelectedPlace(null);

        setCenter({
            lat: lat,
            lng: lng
        });

        // 클릭한 위치 기준 주변 맛집 조회
        searchNearbyFeeds(lat, lng);

    };


    // ========================================
    // 12. DB 맛집 게시물 선택
    // ========================================

    const handleSelectFeed = feed => {

        // 선택한 맛집 정보를 State에 저장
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


    // ========================================
    // 13. 게시물 상세 다이얼로그 열기
    // ========================================

    const openFeedDetail = feed => {

        if (!detailLoginUserId) {

            alert("로그인 후 이용해주세요.");

            return;

        }

        if (!feed) {

            return;

        }

        console.log("상세 조회 게시물:", feed);

        // 선택한 게시물 정보를 저장하면
        // FeedDetailDialog 컴포넌트가 출력됨
        setDetailFeed(feed);

    };


    // ========================================
    // 14. 게시물 상세 다이얼로그 닫기
    // ========================================

    const closeFeedDetail = () => {

        setDetailFeed(null);

    };


    // ========================================
    // 15. 검색 반경 변경
    // ========================================

    const handleRadiusChange = e => {

        const newRadius = Number(e.target.value);

        setRadius(newRadius);

        if (searchPosition) {

            searchNearbyFeeds(

                searchPosition.lat,

                searchPosition.lng,

                newRadius

            );

        }

    };


    // ========================================
    // 16. 거리 단위 변환
    // ========================================

    const formatDistance = distance => {

        const value = Number(distance);

        if (value < 1) {

            return `${Math.round(value * 1000)}m`;

        }

        return `${value.toFixed(2)}km`;

    };


    // ========================================
    // 17. 이미지 주소 변환
    // ========================================

    const getImageUrl = imagePath => {

        if (!imagePath) {

            return undefined;

        }

        if (
            imagePath.startsWith("http://") ||
            imagePath.startsWith("https://")
        ) {

            return imagePath;

        }

        return (
            serverUrl.replace(/\/$/, "") +
            "/" +
            imagePath.replace(/^\//, "")
        );

    };


    // ========================================
    // 18. 지도 로딩 및 오류 처리
    // ========================================

    if (error) {

        return (

            <Typography>
                지도 로딩에 실패했습니다.
            </Typography>

        );

    }

    if (loading) {

        return (

            <Typography>
                지도를 불러오는 중입니다.
            </Typography>

        );

    }


    // ========================================
    // 19. 화면 출력
    // ========================================

    return (

        <Container maxWidth="lg">

            <Stack spacing={2}>

                {/* ============================== */}
                {/* 페이지 제목 */}
                {/* ============================== */}

                <Typography
                    variant="h4"
                    fontWeight={700}
                >

                    주변 맛집 검색

                </Typography>


                {/* ============================== */}
                {/* 검색 영역 */}
                {/* ============================== */}

                <Stack

                    direction={{
                        xs: "column",
                        sm: "row"
                    }}

                    spacing={1}

                >

                    {/* 장소 검색 입력창 */}

                    <TextField

                        fullWidth

                        label="장소 검색"

                        placeholder="음식점, 카페 검색"

                        value={keyword}

                        onChange={e =>
                            setKeyword(e.target.value)
                        }

                        onKeyDown={e => {

                            if (
                                e.key === "Enter" &&
                                !e.nativeEvent.isComposing
                            ) {

                                searchPlace();

                            }

                        }}

                    />


                    {/* 내 위치 버튼 */}

                    <Button

                        variant="contained"

                        color="success"

                        startIcon={<MyLocationIcon />}

                        onClick={handleMyLocation}

                        disabled={locationLoading}

                        sx={{ minWidth: 120 }}

                    >

                        {
                            locationLoading
                                ? "조회 중.."
                                : "내 위치"
                        }

                    </Button>


                    {/* 장소 검색 버튼 */}

                    <Button

                        variant="contained"

                        startIcon={<SearchIcon />}

                        onClick={searchPlace}

                        sx={{ minWidth: 100 }}

                    >

                        검색

                    </Button>


                    {/* 검색 반경 선택 */}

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

                            <MenuItem value={0.5}>
                                500m
                            </MenuItem>

                            <MenuItem value={1}>
                                1km
                            </MenuItem>

                            <MenuItem value={2}>
                                2km
                            </MenuItem>

                            <MenuItem value={3}>
                                3km
                            </MenuItem>

                            <MenuItem value={5}>
                                5km
                            </MenuItem>

                        </Select>

                    </FormControl>

                </Stack>


                {/* ============================== */}
                {/* 검색 결과 및 지도 영역 */}
                {/* ============================== */}

                <Stack

                    direction={{
                        xs: "column",
                        md: "row"
                    }}

                    spacing={2}

                >

                    {/* ============================== */}
                    {/* 왼쪽 검색 결과 영역 */}
                    {/* ============================== */}

                    <Box

                        sx={{

                            width: {
                                xs: "100%",
                                md: 300
                            },

                            height: 500,

                            overflow: "auto",

                            border: "1px solid #ddd",

                            borderRadius: 2,

                            flexShrink: 0

                        }}

                    >

                        {/* 카카오 장소 검색 결과 */}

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


                        {/* ============================== */}
                        {/* DB 주변 맛집 검색 결과 */}
                        {/* ============================== */}

                        <Typography

                            fontWeight={700}

                            sx={{ p: 2 }}

                        >

                            주변 맛집 리뷰 ({nearbyFeeds.length})

                        </Typography>


                        {/* 로딩 중 */}

                        {feedLoading && (

                            <Box
                                sx={{
                                    textAlign: "center",
                                    p: 2
                                }}
                            >

                                <CircularProgress size={24} />

                            </Box>

                        )}


                        {/* 검색 결과가 없는 경우 */}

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


                        {/* 주변 맛집 목록 */}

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


                                    {/* 검색 위치와의 거리 */}

                                    <Chip

                                        label={
                                            formatDistance(
                                                feed.DISTANCE
                                            )
                                        }

                                        size="small"

                                        color="success"

                                        sx={{ ml: 1 }}

                                    />

                                </ListItemButton>

                            ))}

                        </List>

                    </Box>


                    {/* ============================== */}
                    {/* 오른쪽 지도 영역 */}
                    {/* ============================== */}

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

                            {/* ============================== */}
                            {/* 카카오 장소 검색 마커 */}
                            {/* ============================== */}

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

                                        <div
                                            style={{
                                                padding: "8px"
                                            }}
                                        >

                                            {place.place_name}

                                        </div>

                                    )}

                                </MapMarker>

                            ))}


                            {/* ============================== */}
                            {/* 주변 맛집 검색 반경 */}
                            {/* ============================== */}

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


                            {/* ============================== */}
                            {/* DB 맛집 마커 */}
                            {/* ============================== */}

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


                            {/* 지도 확대 및 축소 버튼 */}

                            <ZoomControl

                                position={
                                    window.kakao.maps.ControlPosition.RIGHT
                                }

                            />

                        </Map>

                    </Box>

                </Stack>


                {/* ============================== */}
                {/* 선택한 카카오 장소 정보 */}
                {/* ============================== */}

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

                            전화번호: {
                                selectedPlace.phone || "없음"
                            }

                        </Typography>


                        <Typography>

                            위도: {selectedPlace.y}

                        </Typography>


                        <Typography>

                            경도: {selectedPlace.x}

                        </Typography>

                    </Box>

                )}


                {/* ======================================== */}
                {/* 20. 선택한 DB 맛집 리뷰 정보 */}
                {/* 클릭하면 게시물 상세 다이얼로그 열기 */}
                {/* ======================================== */}

                {selectedFeed && (

                    <Box

                        onClick={() =>
                            openFeedDetail(selectedFeed)
                        }

                        role="button"

                        tabIndex={0}

                        aria-label={
                            `${selectedFeed.TITLE} 상세보기`
                        }

                        onKeyDown={e => {

                            if (
                                e.key === "Enter" ||
                                e.key === " "
                            ) {

                                e.preventDefault();

                                openFeedDetail(selectedFeed);

                            }

                        }}

                        sx={{

                            p: 3,

                            border: "1px solid #ddd",

                            borderRadius: 2,

                            cursor: "pointer",

                            transition: "0.2s",

                            "&:hover": {

                                bgcolor: "action.hover",

                                borderColor: "primary.main",

                                boxShadow: 3,

                                transform: "translateY(-2px)"

                            },

                            "&:focus-visible": {

                                outline: "2px solid",

                                outlineColor: "primary.main"

                            }

                        }}

                    >

                        <Stack

                            direction={{

                                xs: "column",

                                sm: "row"

                            }}

                            spacing={2}

                            alignItems={{

                                xs: "stretch",

                                sm: "center"

                            }}

                        >

                            {/* ============================== */}
                            {/* 게시물 대표 이미지 */}
                            {/* ============================== */}

                            {(selectedFeed.FEED_IMG ||
                                selectedFeed.IMGPATH) && (

                                <Box

                                    component="img"

                                    src={getImageUrl(
                                        selectedFeed.FEED_IMG ||
                                        selectedFeed.IMGPATH
                                    )}

                                    alt={selectedFeed.TITLE}

                                    sx={{

                                        width: {

                                            xs: "100%",

                                            sm: 140

                                        },

                                        height: 140,

                                        objectFit: "cover",

                                        borderRadius: 2

                                    }}

                                />

                            )}


                            {/* ============================== */}
                            {/* 게시물 정보 */}
                            {/* ============================== */}

                            <Stack

                                spacing={1}

                                sx={{

                                    flex: 1,

                                    minWidth: 0

                                }}

                            >

                                {/* 게시물 제목 */}

                                <Typography

                                    variant="h6"

                                    fontWeight={700}

                                >

                                    {selectedFeed.TITLE}

                                </Typography>


                                {/* 작성자 */}

                                <Typography color="text.secondary">

                                    작성자: {

                                        selectedFeed.NICKNAME ||
                                        selectedFeed.USERID

                                    }

                                </Typography>


                                {/* 게시물 내용 */}

                                <Typography

                                    sx={{

                                        display: "-webkit-box",

                                        WebkitLineClamp: 2,

                                        WebkitBoxOrient: "vertical",

                                        overflow: "hidden"

                                    }}

                                >

                                    {selectedFeed.CONTENT}

                                </Typography>


                                {/* 맛집 주소 */}

                                <Typography>

                                    주소: {

                                        selectedFeed.ROAD_ADDR ||
                                        selectedFeed.ADDR ||
                                        "주소 정보 없음"

                                    }

                                </Typography>


                                {/* 검색 위치와의 거리 */}

                                <Typography color="success.main">

                                    검색 위치에서 {

                                        formatDistance(
                                            selectedFeed.DISTANCE
                                        )

                                    }

                                </Typography>

                            </Stack>


                            {/* ============================== */}
                            {/* 상세보기 안내 */}
                            {/* ============================== */}

                            <Stack

                                direction="row"

                                alignItems="center"

                                spacing={0.5}

                                sx={{

                                    color: "primary.main",

                                    flexShrink: 0

                                }}

                            >

                                <Typography

                                    variant="body2"

                                    fontWeight={600}

                                >

                                    상세보기

                                </Typography>

                                <ChevronRightIcon />

                            </Stack>

                        </Stack>

                    </Box>

                )}

            </Stack>


            {/* ======================================== */}
            {/* 21. 게시물 상세 조회 다이얼로그 */}
            {/* ======================================== */}

            {detailFeed && (

                <FeedDetailDialog

                    key={detailFeed.ID}

                    open={true}

                    feed={detailFeed}

                    author={detailFeed}

                    loginUserId={detailLoginUserId}

                    onClose={closeFeedDetail}

                />

            )}

        </Container>

    );

}

export default KakaoMap;