import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { jwtDecode } from "jwt-decode";

import {
    Container,
    Typography,
    Box,
    Avatar,
    Paper,
    Stack,
    Button,
    Card,
    CardMedia,
    CardContent,
    Chip,
    Divider,
    CircularProgress,
    IconButton,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    List,
    ListItem,
    ListItemButton,
    ListItemAvatar,
    ListItemText
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PersonRemoveIcon from "@mui/icons-material/PersonRemove";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import CloseIcon from "@mui/icons-material/Close";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import StarRating from "./StarRating";
import FeedDetailDialog from "./FeedDetailDialog";

function Profile() {

    // ========================================
    // 1. 기본 변수 선언
    // ========================================

    const serverUrl = import.meta.env.VITE_SERVER_URL;

    const navigate = useNavigate();

    // 현재 방문한 사용자의 아이디
    const { userId } = useParams();

    const token = localStorage.getItem("token");

    // 로그인한 사용자의 아이디
    let loginUserId = null;

    try {

        loginUserId = token
            ? jwtDecode(token).userId
            : null;

    } catch (error) {

        console.error("토큰 디코딩 오류:", error);

    }

    // 내 프로필인지 확인
    const isMyProfile = loginUserId === userId;


    // ========================================
    // 2. 프로필 관련 State
    // ========================================

    // 방문한 사용자 정보
    const [user, setUser] = useState(null);

    // 작성한 게시물 목록
    const [feedList, setFeedList] = useState([]);

    // 상세 조회할 게시물
    const [selectedFeed, setSelectedFeed] = useState(null);

    // 팔로우 여부
    const [following, setFollowing] = useState(false);

    // 페이지 로딩 여부
    const [loading, setLoading] = useState(true);

    // 팔로우 처리 중인지 확인
    const [followLoading, setFollowLoading] = useState(false);

    // 에러 메시지
    const [error, setError] = useState("");


    // ========================================
    // 3. 팔로워 / 팔로잉 모달 관련 State
    // ========================================

    // 모달창 열림 여부
    const [followOpen, setFollowOpen] = useState(false);

    // 팔로워인지 팔로잉인지 구분
    const [followType, setFollowType] = useState("followers");

    // 회원 목록
    const [followList, setFollowList] = useState([]);

    // 회원 목록 로딩 여부
    const [followListLoading, setFollowListLoading] =
        useState(false);

    // 회원 목록 조회 오류
    const [followListError, setFollowListError] =
        useState("");


    // ========================================
    // 4. 공통 API 요청 함수
    // ========================================

    const request = async (url, options = {}) => {

        const res = await fetch(
            `${serverUrl}${url}`,
            {
                ...options,

                headers: {
                    Authorization: `Bearer ${token}`,
                    ...options.headers
                }
            }
        );

        const contentType =
            res.headers.get("content-type");

        // JSON 응답이 아닌 경우
        if (!contentType?.includes("application/json")) {

            const responseText = await res.text();

            console.error("API 요청 주소:", url);
            console.error("HTTP 상태 코드:", res.status);
            console.error("서버 응답:", responseText);

            throw new Error(
                `API 요청 실패 (${res.status}): ${url}`
            );

        }

        const json = await res.json();

        if (!res.ok || json.success === false) {

            throw new Error(
                json.message || "요청에 실패했습니다."
            );

        }

        return json;

    };


    // ========================================
    // 5. 사용자 프로필 정보 조회
    // ========================================

    useEffect(() => {

        let active = true;

        const loadProfile = async () => {

            setLoading(true);
            setError("");
            setUser(null);
            setFeedList([]);
            setFollowing(false);

            // 팔로워 / 팔로잉 모달창 초기화
            setFollowOpen(false);
            setFollowList([]);
            setFollowListError("");

            // 게시물 상세 모달창 초기화
            setSelectedFeed(null);

            try {

                const encodedId =
                    encodeURIComponent(userId);

                const [userData, feedData, followData] =
                    await Promise.all([

                        // 회원 정보 조회
                        request(`/user/${encodedId}`),

                        // 작성한 게시물 조회
                        request(`/feed/user/${encodedId}`),

                        // 팔로우 여부 조회
                        isMyProfile
                            ? Promise.resolve({
                                following: false
                            })
                            : request(
                                `/follow/status/${encodedId}`
                            )

                    ]);

                if (!active) {
                    return;
                }

                if (!userData.info) {

                    throw new Error(
                        "회원 정보가 없습니다."
                    );

                }

                // 회원 정보 저장
                setUser(userData.info);

                // 게시물 목록 저장
                setFeedList(
                    feedData.feedList || []
                );

                // 팔로우 여부 저장
                setFollowing(
                    followData.following === true
                );

            } catch (error) {

                if (active) {

                    console.error(
                        "프로필 조회 오류:",
                        error
                    );

                    setError(error.message);

                }

            } finally {

                if (active) {

                    setLoading(false);

                }

            }

        };

        if (loginUserId && userId) {

            loadProfile();

        }

        return () => {

            active = false;

        };

    }, [userId, loginUserId, token]);


    // ========================================
    // 6. 팔로우 및 언팔로우 처리
    // ========================================

    const toggleFollow = async () => {

        if (followLoading || isMyProfile) {

            return;

        }

        setFollowLoading(true);

        try {

            const encodedId =
                encodeURIComponent(userId);

            if (following) {

                // 언팔로우
                await request(
                    `/follow/${encodedId}`,
                    {
                        method: "DELETE"
                    }
                );

            } else {

                // 팔로우
                await request(
                    "/follow",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            targetUserId: userId
                        })
                    }
                );

            }

            // 팔로우 상태 및 회원 정보 다시 조회
            const [followData, userData] =
                await Promise.all([

                    request(`/follow/status/${encodedId}`),

                    request(`/user/${encodedId}`)

                ]);

            setFollowing(
                followData.following === true
            );

            setUser(userData.info);

        } catch (error) {

            console.error(
                "팔로우 처리 오류:",
                error
            );

            alert(error.message);

        } finally {

            setFollowLoading(false);

        }

    };


    // ========================================
    // 7. 팔로워 / 팔로잉 목록 조회
    // ========================================

    const getFollowList = async (type) => {

        setFollowListLoading(true);
        setFollowListError("");
        setFollowList([]);

        try {

            const encodedId =
                encodeURIComponent(userId);

            // 팔로워인지 팔로잉인지 구분
            const url = type === "followers"

                ? `/follow/followers/${encodedId}`

                : `/follow/following/${encodedId}`;

            console.log("목록 조회 API:", url);

            const json = await request(url);

            console.log("목록 조회 결과:", json);

            if (type === "followers") {

                setFollowList(
                    json.followerList || []
                );

            } else {

                setFollowList(
                    json.followingList || []
                );

            }

        } catch (error) {

            console.error(
                "팔로우 목록 조회 오류:",
                error
            );

            setFollowListError(error.message);

        } finally {

            setFollowListLoading(false);

        }

    };


    // ========================================
    // 8. 팔로워 / 팔로잉 모달창 열기
    // ========================================

    const openFollowDialog = (type) => {

        console.log("모달창 열기:", type);

        // 팔로워인지 팔로잉인지 저장
        setFollowType(type);

        // 모달창 열기
        setFollowOpen(true);

        // 회원 목록 조회
        getFollowList(type);

    };


    // ========================================
    // 9. 팔로워 / 팔로잉 모달창 닫기
    // ========================================

    const closeFollowDialog = () => {

        setFollowOpen(false);

    };


    // ========================================
    // 10. 다른 회원 프로필 방문
    // ========================================

    const goUserProfile = (targetUserId) => {

        // 모달창 닫기
        setFollowOpen(false);
        setSelectedFeed(null);

        // 해당 회원의 프로필로 이동
        navigate(
            `/profile/${encodeURIComponent(targetUserId)}`
        );

    };


    // ========================================
    // 11. 게시물 상세 모달창 열기
    // ========================================

    const openFeedDetail = (feed) => {

        console.log("선택한 게시물:", feed);

        // 클릭한 게시물 정보 저장
        setSelectedFeed(feed);

    };


    // ========================================
    // 12. 게시물 상세 모달창 닫기
    // ========================================

    const closeFeedDetail = () => {

        setSelectedFeed(null);

    };


    // ========================================
    // 13. 로그인 확인
    // ========================================

    if (!loginUserId) {

        return (

            <Alert severity="warning">
                로그인 후 이용해주세요.
            </Alert>

        );

    }


    // ========================================
    // 14. 로딩 화면
    // ========================================

    if (loading) {

        return (

            <Box
                sx={{
                    display: "flex",
                    justifyContent: "center",
                    py: 10
                }}
            >

                <CircularProgress />

            </Box>

        );

    }


    // ========================================
    // 15. 에러 화면
    // ========================================

    if (error || !user) {

        return (

            <Stack spacing={2}>

                <Alert severity="error">

                    {error || "회원 정보가 없습니다."}

                </Alert>

                <Button
                    onClick={() => navigate("/feed")}
                >
                    피드로 돌아가기
                </Button>

            </Stack>

        );

    }


    // ========================================
    // 16. 화면 출력
    // ========================================

    return (

        <Container maxWidth="md" disableGutters>

            {/* ============================== */}
            {/* 상단 뒤로가기 버튼 */}
            {/* ============================== */}

            <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ mb: 2 }}
            >

                <IconButton
                    aria-label="뒤로가기"
                    onClick={() => navigate(-1)}
                >

                    <ArrowBackIcon />

                </IconButton>

                <Typography
                    variant="h6"
                    fontWeight={700}
                >
                    사용자 프로필
                </Typography>

            </Stack>


            {/* ============================== */}
            {/* 사용자 프로필 영역 */}
            {/* ============================== */}

            <Paper
                elevation={2}
                sx={{
                    p: { xs: 2, sm: 3 },
                    borderRadius: 3
                }}
            >

                <Stack
                    spacing={1}
                    alignItems="center"
                    sx={{ mb: 3 }}
                >

                    {/* 프로필 이미지 */}

                    <Avatar
                        src={
                            user.PROFILE_IMG
                                ? `${serverUrl}${user.PROFILE_IMG}`
                                : undefined
                        }
                        sx={{
                            width: 100,
                            height: 100,
                            mb: 1
                        }}
                    />


                    {/* 닉네임 */}

                    <Typography
                        variant="h5"
                        fontWeight={700}
                    >

                        {user.NICKNAME || user.NAME}

                    </Typography>


                    {/* 아이디 */}

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >

                        @{user.USERID}

                    </Typography>

                </Stack>


                {/* ============================== */}
                {/* 팔로워, 팔로잉, 게시물 개수 */}
                {/* ============================== */}

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        textAlign: "center",
                        gap: 2
                    }}
                >

                    {/* 팔로워 클릭 영역 */}

                    <Box
                        component="button"
                        type="button"

                        onClick={() =>
                            openFollowDialog("followers")
                        }

                        sx={{
                            cursor: "pointer",
                            border: "none",
                            background: "transparent",
                            color: "inherit",
                            borderRadius: 2,
                            py: 1,

                            "&:hover": {
                                bgcolor: "action.hover"
                            }
                        }}
                    >

                        <Typography
                            component="span"
                            display="block"
                            color="text.secondary"
                        >
                            팔로워
                        </Typography>

                        <Typography
                            component="span"
                            display="block"
                            variant="h6"
                            fontWeight={700}
                        >

                            {user.FOLLOWER ?? 0}

                        </Typography>

                    </Box>


                    {/* 팔로잉 클릭 영역 */}

                    <Box
                        component="button"
                        type="button"

                        onClick={() =>
                            openFollowDialog("following")
                        }

                        sx={{
                            cursor: "pointer",
                            border: "none",
                            background: "transparent",
                            color: "inherit",
                            borderRadius: 2,
                            py: 1,

                            "&:hover": {
                                bgcolor: "action.hover"
                            }
                        }}
                    >

                        <Typography
                            component="span"
                            display="block"
                            color="text.secondary"
                        >
                            팔로잉
                        </Typography>

                        <Typography
                            component="span"
                            display="block"
                            variant="h6"
                            fontWeight={700}
                        >

                            {user.FOLLOWING ?? 0}

                        </Typography>

                    </Box>


                    {/* 게시물 개수 */}

                    <Box sx={{ py: 1 }}>

                        <Typography color="text.secondary">
                            게시물
                        </Typography>

                        <Typography
                            variant="h6"
                            fontWeight={700}
                        >

                            {user.CNT ?? 0}

                        </Typography>

                    </Box>

                </Box>


                {/* ============================== */}
                {/* 팔로우 / 언팔로우 버튼 */}
                {/* ============================== */}

                <Box sx={{ mt: 3 }}>

                    {isMyProfile ? (

                        <Button
                            fullWidth
                            variant="outlined"

                            onClick={() =>
                                navigate("/mypage")
                            }
                        >
                            내 프로필 관리
                        </Button>

                    ) : (

                        <Button
                            fullWidth

                            variant={
                                following
                                    ? "outlined"
                                    : "contained"
                            }

                            disabled={followLoading}

                            startIcon={
                                following
                                    ? <PersonRemoveIcon />
                                    : <PersonAddIcon />
                            }

                            onClick={toggleFollow}
                        >

                            {followLoading

                                ? "처리 중..."

                                : following

                                    ? "언팔로우"

                                    : "팔로우"}

                        </Button>

                    )}

                </Box>


                {/* ============================== */}
                {/* 자기소개 */}
                {/* ============================== */}

                <Box sx={{ mt: 3 }}>

                    <Typography
                        variant="h6"
                        fontWeight={600}
                        gutterBottom
                    >
                        자기소개
                    </Typography>

                    <Typography
                        color="text.secondary"
                        sx={{
                            whiteSpace: "pre-wrap"
                        }}
                    >

                        {user.INTRO ||
                            "등록된 자기소개가 없습니다."}

                    </Typography>

                </Box>

            </Paper>


            {/* ============================== */}
            {/* 작성한 게시물 목록 */}
            {/* ============================== */}

            <Box sx={{ mt: 4 }}>

                <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{ mb: 2 }}
                >

                    작성한 게시물 ({feedList.length})

                </Typography>

                <Divider sx={{ mb: 3 }} />


                {/* 게시물이 없는 경우 */}

                {feedList.length === 0 && (

                    <Stack
                        spacing={2}
                        alignItems="center"
                        sx={{ py: 8 }}
                    >

                        <RestaurantIcon
                            sx={{
                                fontSize: 50,
                                color: "text.disabled"
                            }}
                        />

                        <Typography color="text.secondary">

                            등록된 맛집 게시물이 없습니다.

                        </Typography>

                    </Stack>

                )}


                {/* ============================== */}
                {/* 게시물 목록 출력 */}
                {/* ============================== */}

                <Box
                    sx={{
                        display: "grid",

                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "repeat(2, 1fr)",
                            md: "repeat(3, 1fr)"
                        },

                        gap: 2
                    }}
                >

                    {feedList.map((feed) => (

                        <Card
                            key={feed.ID}
                            variant="outlined"

                            // 게시물 클릭 시 상세 모달 열기
                            onClick={() =>
                                openFeedDetail(feed)
                            }

                            role="button"
                            tabIndex={0}

                            aria-label={
                                `${feed.TITLE} 상세보기`
                            }

                            // 키보드로도 상세 모달 열기
                            onKeyDown={(e) => {

                                if (
                                    e.key === "Enter" ||
                                    e.key === " "
                                ) {

                                    e.preventDefault();

                                    openFeedDetail(feed);

                                }

                            }}

                            sx={{
                                borderRadius: 3,
                                minWidth: 0,
                                cursor: "pointer",
                                transition: "0.2s",

                                "&:hover": {
                                    boxShadow: 3,
                                    transform: "translateY(-3px)"
                                },

                                "&:focus-visible": {
                                    outline: "2px solid",
                                    outlineColor: "primary.main"
                                }
                            }}
                        >

                            {/* 게시물 대표 이미지 */}

                            {feed.FEED_IMG || feed.IMGPATH ? (

                                <CardMedia
                                    component="img"

                                    image={
                                        `${serverUrl}${feed.FEED_IMG || feed.IMGPATH}`
                                    }

                                    alt={feed.TITLE}

                                    sx={{
                                        height: 180,
                                        objectFit: "cover"
                                    }}
                                />

                            ) : (

                                <Box
                                    sx={{
                                        height: 180,
                                        bgcolor: "grey.100",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center"
                                    }}
                                >

                                    <RestaurantIcon
                                        sx={{
                                            fontSize: 50,
                                            color: "text.disabled"
                                        }}
                                    />

                                </Box>

                            )}


                            <CardContent>

                                <Stack spacing={1}>

                                    {/* 카테고리 */}

                                    <Chip
                                        label={
                                            feed.CATE_LABEL ||
                                            "미분류"
                                        }

                                        size="small"

                                        sx={{
                                            alignSelf: "flex-start"
                                        }}
                                    />


                                    {/* 게시물 제목 */}

                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={700}
                                        noWrap
                                    >

                                        {feed.TITLE}

                                    </Typography>


                                    {/* 게시물 내용 */}

                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{
                                            display: "-webkit-box",
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: "vertical",
                                            overflow: "hidden"
                                        }}
                                    >

                                        {feed.CONTENT}

                                    </Typography>


                                    {/* 별점 */}

                                    {feed.RATING != null ? (

                                        <StarRating
                                            rating={Number(feed.RATING)}
                                            readOnly={true}
                                        />

                                    ) : (

                                        <Typography variant="caption">

                                            별점 없음

                                        </Typography>

                                    )}

                                </Stack>

                            </CardContent>

                        </Card>

                    ))}

                </Box>

            </Box>


            {/* ======================================== */}
            {/* 17. 팔로워 / 팔로잉 목록 모달창 */}
            {/* ======================================== */}

            <Dialog
                open={followOpen}
                onClose={closeFollowDialog}
                fullWidth
                maxWidth="xs"
            >

                {/* 모달창 제목 */}

                <DialogTitle>

                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                    >

                        <Typography
                            variant="h6"
                            fontWeight={700}
                            component="span"
                        >

                            {followType === "followers"

                                ? "팔로워 목록"

                                : "팔로잉 목록"}

                        </Typography>

                        <IconButton
                            onClick={closeFollowDialog}
                            aria-label="닫기"
                        >

                            <CloseIcon />

                        </IconButton>

                    </Stack>

                </DialogTitle>


                {/* 모달창 내용 */}

                <DialogContent
                    dividers
                    sx={{
                        minHeight: 180,
                        maxHeight: 400,
                        p: 1
                    }}
                >

                    {/* 목록 로딩 중 */}

                    {followListLoading && (

                        <Box
                            sx={{
                                display: "flex",
                                justifyContent: "center",
                                py: 5
                            }}
                        >

                            <CircularProgress size={30} />

                        </Box>

                    )}


                    {/* 오류가 발생한 경우 */}

                    {!followListLoading &&
                        followListError && (

                            <Alert severity="error">

                                {followListError}

                            </Alert>

                        )}


                    {/* 회원 목록이 없는 경우 */}

                    {!followListLoading &&
                        !followListError &&
                        followList.length === 0 && (

                            <Typography
                                color="text.secondary"
                                textAlign="center"
                                sx={{ py: 5 }}
                            >

                                {followType === "followers"

                                    ? "팔로워가 없습니다."

                                    : "팔로잉한 회원이 없습니다."}

                            </Typography>

                        )}


                    {/* 회원 목록 출력 */}

                    {!followListLoading &&
                        !followListError &&
                        followList.length > 0 && (

                            <List disablePadding>

                                {followList.map((member) => (

                                    <ListItem
                                        key={member.USERID}
                                        disablePadding
                                        divider
                                    >

                                        <ListItemButton

                                            onClick={() =>
                                                goUserProfile(
                                                    member.USERID
                                                )
                                            }

                                            sx={{
                                                py: 1.5,
                                                borderRadius: 1
                                            }}
                                        >

                                            {/* 회원 프로필 이미지 */}

                                            <ListItemAvatar>

                                                <Avatar
                                                    src={
                                                        member.PROFILE_IMG

                                                            ? `${serverUrl}${member.PROFILE_IMG}`

                                                            : undefined
                                                    }

                                                    sx={{
                                                        width: 44,
                                                        height: 44
                                                    }}
                                                />

                                            </ListItemAvatar>


                                            {/* 닉네임 및 아이디 */}

                                            <ListItemText
                                                primary={
                                                    member.NICKNAME ||
                                                    member.USERID
                                                }

                                                secondary={
                                                    `@${member.USERID}`
                                                }
                                            />


                                            {/* 프로필 이동 아이콘 */}

                                            <ChevronRightIcon
                                                sx={{
                                                    color: "text.secondary"
                                                }}
                                            />

                                        </ListItemButton>

                                    </ListItem>

                                ))}

                            </List>

                        )}

                </DialogContent>


                {/* 모달창 하단 닫기 버튼 */}

                <DialogActions>

                    <Button
                        onClick={closeFollowDialog}
                    >
                        닫기
                    </Button>

                </DialogActions>

            </Dialog>


            {/* ======================================== */}
            {/* 18. 게시물 상세 조회 모달창 */}
            {/* ======================================== */}

            {selectedFeed && (

                <FeedDetailDialog

                    key={selectedFeed.ID}

                    feed={selectedFeed}

                    author={user}

                    loginUserId={loginUserId}

                    onClose={closeFeedDetail}

                />

            )}

        </Container>

    );

}

export default Profile;