import { useEffect, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";

import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Box,
    Stack,
    Typography,
    Avatar,
    Chip,
    Button,
    IconButton,
    TextField,
    Divider,
    CircularProgress,
    Alert
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import PlaceIcon from "@mui/icons-material/Place";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SendIcon from "@mui/icons-material/Send";

import StarRating from "./StarRating";


function FeedDetailDialog({
    feed,
    author,
    loginUserId,
    onClose,
    open = true
}) {

    // ========================================
    // 1. 기본 변수 선언
    // ========================================

    const serverUrl = import.meta.env.VITE_SERVER_URL;

    const token = localStorage.getItem("token");

    const feedId = feed?.ID;

    let currentUserId = loginUserId;

    // 부모 컴포넌트에서 로그인 아이디를 전달하지 않은 경우
    if (!currentUserId && token) {

        try {

            currentUserId = jwtDecode(token).userId;

        } catch (error) {

            console.error("토큰 디코딩 오류:", error);

        }

    }


    // ========================================
    // 2. State 선언
    // ========================================

    // 댓글 목록
    const [commentList, setCommentList] = useState([]);

    // 입력한 댓글 내용
    const [comment, setComment] = useState("");

    // 게시물 좋아요 여부
    const [feedLiked, setFeedLiked] = useState(false);

    // 게시물 좋아요 개수
    const [likedCountFeed, setLikedCountFeed] = useState(0);

    // 초기 데이터 조회 중인지 확인
    const [loading, setLoading] = useState(true);

    // 좋아요 및 댓글 처리 중인지 확인
    const [actionLoading, setActionLoading] = useState(false);

    // 오류 메시지
    const [error, setError] = useState("");


    // ========================================
    // 3. 이미지 경로 처리 함수
    // ========================================

    const getImageUrl = (imagePath) => {

        if (!imagePath) {

            return undefined;

        }

        // 이미 전체 URL인 경우
        if (
            imagePath.startsWith("http://") ||
            imagePath.startsWith("https://")
        ) {

            return imagePath;

        }

        // 상대 경로인 경우 서버 주소 추가
        return (
            serverUrl.replace(/\/$/, "") +
            "/" +
            imagePath.replace(/^\//, "")
        );

    };


    // ========================================
    // 4. 공통 API 요청 함수
    // ========================================

    const request = useCallback(async (url, options = {}) => {

        const res = await fetch(
            `${serverUrl}${url}`,
            {
                ...options,

                headers: {

                    "Content-Type": "application/json",

                    ...(token
                        ? {
                            Authorization: `Bearer ${token}`
                        }
                        : {}
                    ),

                    ...options.headers

                }
            }
        );

        const contentType = res.headers.get("content-type");

        if (!contentType?.includes("application/json")) {

            const responseText = await res.text();

            console.error("요청 주소:", url);
            console.error("서버 응답:", responseText);

            throw new Error(
                `API 요청 실패 (${res.status}): ${url}`
            );

        }

        const data = await res.json();

        if (!res.ok || data.success === false) {

            throw new Error(
                data.message || "서버 요청에 실패했습니다."
            );

        }

        return data;

    }, [serverUrl, token]);


    // ========================================
    // 5. 댓글 목록 조회
    // ========================================

    const getCommentList = useCallback(async () => {

        const params = new URLSearchParams({
            feedId: String(feedId),
            userId: currentUserId
        });

        const data = await request(
            `/feed/comment?${params.toString()}`
        );

        return data.commentList || [];

    }, [feedId, currentUserId, request]);


    // ========================================
    // 6. 게시물 좋아요 여부 조회
    // ========================================

    const checkFavoriteFeed = useCallback(async () => {

        const data = await request(
            "/feed/retrieve-like",
            {
                method: "POST",

                body: JSON.stringify({
                    feedId: feedId,
                    userId: currentUserId
                })
            }
        );

        return data.liked === true;

    }, [feedId, currentUserId, request]);


    // ========================================
    // 7. 게시물 좋아요 개수 조회
    // ========================================

    const loadFavoriteCount = useCallback(async () => {

        const data = await request(
            `/feed/load-fav-count-feed/${feedId}`
        );

        return Number(data.cnt || 0);

    }, [feedId, request]);


    // ========================================
    // 8. 상세 모달창 초기 데이터 조회
    // ========================================

    useEffect(() => {

        if (!open || feedId == null) {

            return;

        }

        if (!currentUserId) {

            setError("로그인 후 이용해주세요.");
            setLoading(false);

            return;

        }

        let active = true;

        const loadDetail = async () => {

            setLoading(true);
            setError("");

            setComment("");
            setCommentList([]);
            setFeedLiked(false);
            setLikedCountFeed(0);

            try {

                const [
                    comments,
                    liked,
                    count
                ] = await Promise.all([

                    getCommentList(),

                    checkFavoriteFeed(),

                    loadFavoriteCount()

                ]);

                if (!active) {

                    return;

                }

                setCommentList(comments);

                setFeedLiked(liked);

                setLikedCountFeed(count);

            } catch (error) {

                console.error("게시물 상세 조회 오류:", error);

                if (active) {

                    setError(error.message);

                }

            } finally {

                if (active) {

                    setLoading(false);

                }

            }

        };

        loadDetail();

        return () => {

            active = false;

        };

    }, [
        open,
        feedId,
        currentUserId,
        getCommentList,
        checkFavoriteFeed,
        loadFavoriteCount
    ]);


    // ========================================
    // 9. 게시물 좋아요 등록 및 취소
    // ========================================

    const changeFeedLike = async () => {

        if (
            feedId == null ||
            !currentUserId ||
            loading ||
            actionLoading
        ) {

            return;

        }

        setActionLoading(true);
        setError("");

        try {

            await request(
                "/feed/like",
                {
                    method: "POST",

                    body: JSON.stringify({

                        feedId: feedId,

                        userId: currentUserId,

                        kind: feedLiked ? "D" : "I"

                    })
                }
            );

            // 변경된 좋아요 정보 다시 조회
            const [liked, count] = await Promise.all([

                checkFavoriteFeed(),

                loadFavoriteCount()

            ]);

            setFeedLiked(liked);

            setLikedCountFeed(count);

        } catch (error) {

            console.error("게시물 좋아요 오류:", error);

            setError(error.message);

        } finally {

            setActionLoading(false);

        }

    };


    // ========================================
    // 10. 댓글 등록
    // ========================================

    const addComment = async () => {

        if (
            feedId == null ||
            !currentUserId ||
            loading ||
            actionLoading
        ) {

            return;

        }

        if (!comment.trim()) {

            return;

        }

        setActionLoading(true);
        setError("");

        try {

            await request(
                "/feed/comment",
                {
                    method: "POST",

                    body: JSON.stringify({

                        feedId: feedId,

                        userId: currentUserId,

                        content: comment.trim()

                    })
                }
            );

            // 댓글 입력창 초기화
            setComment("");

            // 변경된 댓글 목록 다시 조회
            const comments = await getCommentList();

            setCommentList(comments);

        } catch (error) {

            console.error("댓글 등록 오류:", error);

            setError(error.message);

        } finally {

            setActionLoading(false);

        }

    };


    // ========================================
    // 11. 댓글 좋아요 등록 및 취소
    // ========================================

    const changeCommentLike = async (item) => {

        if (
            !currentUserId ||
            loading ||
            actionLoading
        ) {

            return;

        }

        setActionLoading(true);
        setError("");

        try {

            await request(
                "/feed/comment/like",
                {
                    method: "POST",

                    body: JSON.stringify({

                        commentId: item.COMMENTID,

                        userId: currentUserId,

                        kind:
                            Number(item.SELECTED) === 1
                                ? "D"
                                : "I"

                    })
                }
            );

            // 댓글 좋아요 반영
            const comments = await getCommentList();

            setCommentList(comments);

        } catch (error) {

            console.error("댓글 좋아요 오류:", error);

            setError(error.message);

        } finally {

            setActionLoading(false);

        }

    };


    // ========================================
    // 12. 게시물 데이터 확인
    // ========================================

    if (!feed) {

        return null;

    }


    // ========================================
    // 13. 게시물 및 작성자 정보
    // ========================================

    // 프로필 페이지와 주변 찾기 페이지 모두 지원
    const feedImage =
        feed.FEED_IMG ||
        feed.IMGPATH ||
        null;

    const profileImage =
        author?.PROFILE_IMG ||
        feed.PROFILE_IMG ||
        null;

    const authorId =
        feed.USERID ||
        author?.USERID ||
        "";

    const authorName =
        author?.NICKNAME ||
        feed.NICKNAME ||
        author?.NAME ||
        authorId;

    const address =
        feed.ROAD_ADDR ||
        feed.ADDR ||
        "주소 정보 없음";


    // ========================================
    // 14. 화면 출력
    // ========================================

    return (

        <Dialog

            open={open && Boolean(feed)}

            onClose={onClose}

            fullWidth

            maxWidth="lg"

            slotProps={{
                paper: {
                    sx: {
                        borderRadius: 3
                    }
                }
            }}

        >

            {/* ========================================
                다이얼로그 상단 제목 영역
            ======================================== */}

            <DialogTitle
                sx={{
                    pr: 6,
                    fontWeight: 700
                }}
            >

                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                >

                    {/* 카테고리 */}

                    <Chip
                        label={
                            feed.CATE_LABEL ||
                            "미분류"
                        }
                        size="small"
                        sx={{
                            bgcolor: "grey.100",
                            fontWeight: 600
                        }}
                    />


                    {/* 게시물 제목 */}

                    <Typography
                        variant="h6"
                        fontWeight={700}
                    >

                        {feed.TITLE}

                    </Typography>


                    {/* 게시물 좋아요 */}

                    <IconButton

                        size="small"

                        aria-label="게시물 좋아요"

                        aria-pressed={feedLiked}

                        disabled={
                            loading ||
                            actionLoading ||
                            !currentUserId
                        }

                        onClick={changeFeedLike}

                    >

                        {feedLiked ? (

                            <FavoriteIcon
                                sx={{
                                    color: "error.main"
                                }}
                            />

                        ) : (

                            <FavoriteBorderIcon
                                sx={{
                                    color: "error.main"
                                }}
                            />

                        )}

                    </IconButton>


                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >

                        ({likedCountFeed})

                    </Typography>

                </Stack>


                {/* 오른쪽 상단 닫기 버튼 */}

                <IconButton

                    onClick={onClose}

                    aria-label="닫기"

                    sx={{
                        position: "absolute",
                        right: 8,
                        top: 8
                    }}

                >

                    <CloseIcon />

                </IconButton>

            </DialogTitle>


            {/* ========================================
                다이얼로그 본문 영역
            ======================================== */}

            <DialogContent dividers>

                {/* 오류 메시지 */}

                {error && (

                    <Alert
                        severity="error"
                        sx={{ mb: 2 }}
                        onClose={() => setError("")}
                    >

                        {error}

                    </Alert>

                )}


                <Stack

                    direction={{
                        xs: "column",
                        md: "row"
                    }}

                    spacing={3}

                    alignItems="flex-start"

                >

                    {/* ========================================
                        왼쪽 게시물 정보 영역
                    ======================================== */}

                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            width: "100%"
                        }}
                    >

                        {/* 게시물 작성자 */}

                        <Stack

                            direction="row"

                            spacing={1.5}

                            alignItems="center"

                            sx={{ mb: 2 }}

                        >

                            <Avatar

                                src={getImageUrl(profileImage)}

                                alt={authorName}

                                sx={{
                                    width: 44,
                                    height: 44
                                }}

                            />


                            <Box>

                                <Typography
                                    variant="body1"
                                    fontWeight={700}
                                >

                                    {authorName}

                                </Typography>


                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >

                                    @{authorId}

                                </Typography>

                            </Box>

                        </Stack>


                        {/* 게시물 이미지 */}

                        {feedImage ? (

                            <Box

                                component="img"

                                src={getImageUrl(feedImage)}

                                alt={feed.TITLE}

                                sx={{

                                    display: "block",

                                    width: "100%",

                                    maxHeight: "60vh",

                                    objectFit: "contain",

                                    bgcolor: "grey.100",

                                    borderRadius: 2

                                }}

                            />

                        ) : (

                            <Box

                                sx={{

                                    height: 280,

                                    bgcolor: "grey.100",

                                    borderRadius: 2,

                                    display: "flex",

                                    flexDirection: "column",

                                    alignItems: "center",

                                    justifyContent: "center",

                                    gap: 1

                                }}

                            >

                                <RestaurantIcon
                                    sx={{
                                        fontSize: 60,
                                        color: "grey.400"
                                    }}
                                />


                                <Typography color="text.secondary">

                                    등록된 이미지가 없습니다.

                                </Typography>

                            </Box>

                        )}


                        {/* 별점 */}

                        <Box sx={{ mt: 2 }}>

                            {feed.RATING != null ? (

                                <StarRating

                                    rating={Number(feed.RATING)}

                                    readOnly={true}

                                />

                            ) : (

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >

                                    등록된 별점이 없습니다.

                                </Typography>

                            )}

                        </Box>


                        {/* 맛집 주소 */}

                        <Stack

                            direction="row"

                            spacing={1}

                            alignItems="center"

                            sx={{ mt: 2 }}

                        >

                            <PlaceIcon
                                sx={{
                                    color: "error.main"
                                }}
                            />


                            <Typography

                                variant="body2"

                                color="text.secondary"

                            >

                                {address}

                            </Typography>

                        </Stack>


                        <Divider sx={{ my: 2 }} />


                        {/* 게시물 제목 */}

                        <Typography

                            variant="h6"

                            fontWeight={700}

                            sx={{ mb: 1 }}

                        >

                            {feed.TITLE}

                        </Typography>


                        {/* 게시물 내용 */}

                        <Typography

                            variant="body1"

                            sx={{

                                whiteSpace: "pre-wrap",

                                overflowWrap: "anywhere",

                                lineHeight: 1.8

                            }}

                        >

                            {feed.CONTENT}

                        </Typography>

                    </Box>


                    {/* ========================================
                        오른쪽 댓글 영역
                    ======================================== */}

                    <Box

                        sx={{

                            width: {
                                xs: "100%",
                                md: 320
                            },

                            flexShrink: 0

                        }}

                    >

                        {/* 댓글 제목 */}

                        <Typography

                            variant="h6"

                            fontWeight={700}

                            sx={{ mb: 2 }}

                        >

                            댓글 ({commentList.length})

                        </Typography>


                        <Divider />


                        {/* 댓글 로딩 */}

                        {loading ? (

                            <Box

                                sx={{

                                    display: "flex",

                                    justifyContent: "center",

                                    py: 4

                                }}

                            >

                                <CircularProgress size={30} />

                            </Box>

                        ) : commentList.length === 0 ? (

                            /* 댓글이 없는 경우 */

                            <Box

                                sx={{

                                    textAlign: "center",

                                    py: 4

                                }}

                            >

                                <Typography

                                    variant="body2"

                                    color="text.secondary"

                                >

                                    등록된 댓글이 없습니다.

                                </Typography>


                                <Typography

                                    variant="caption"

                                    color="text.secondary"

                                >

                                    첫 번째 댓글을 작성해 보세요!

                                </Typography>

                            </Box>

                        ) : (

                            /* 댓글 목록 */

                            <Box

                                sx={{

                                    maxHeight: 420,

                                    overflowY: "auto",

                                    pr: 1

                                }}

                            >

                                {commentList.map(item => (

                                    <Box

                                        key={item.COMMENTID}

                                        sx={{

                                            py: 2,

                                            borderBottom: "1px solid",

                                            borderColor: "divider"

                                        }}

                                    >

                                        <Stack

                                            direction="row"

                                            spacing={1.5}

                                            alignItems="flex-start"

                                        >

                                            {/* 댓글 작성자 프로필 사진 */}

                                            <Avatar

                                                src={
                                                    getImageUrl(
                                                        item.PROFILE_IMG
                                                    )
                                                }

                                                alt={
                                                    item.NICKNAME ||
                                                    item.USERID
                                                }

                                                sx={{

                                                    width: 36,

                                                    height: 36

                                                }}

                                            />


                                            <Box

                                                sx={{

                                                    flex: 1,

                                                    minWidth: 0

                                                }}

                                            >

                                                {/* 댓글 작성자 닉네임 */}

                                                <Typography

                                                    variant="body2"

                                                    fontWeight={700}

                                                >

                                                    {
                                                        item.NICKNAME ||
                                                        item.USERID
                                                    }

                                                </Typography>


                                                {/* 댓글 작성자 아이디 */}

                                                <Typography

                                                    variant="caption"

                                                    color="text.secondary"

                                                >

                                                    @{item.USERID}

                                                </Typography>


                                                {/* 댓글 내용 */}

                                                <Typography

                                                    variant="body2"

                                                    sx={{

                                                        mt: 0.5,

                                                        whiteSpace: "pre-wrap",

                                                        overflowWrap: "anywhere"

                                                    }}

                                                >

                                                    {item.CONTENT}

                                                </Typography>


                                                {/* 댓글 좋아요 */}

                                                <Stack

                                                    direction="row"

                                                    spacing={0.5}

                                                    alignItems="center"

                                                    sx={{ mt: 0.5 }}

                                                >

                                                    <IconButton

                                                        size="small"

                                                        aria-label="댓글 좋아요"

                                                        aria-pressed={
                                                            Number(
                                                                item.SELECTED
                                                            ) === 1
                                                        }

                                                        disabled={
                                                            actionLoading ||
                                                            !currentUserId
                                                        }

                                                        onClick={() => {

                                                            changeCommentLike(
                                                                item
                                                            );

                                                        }}

                                                    >

                                                        {
                                                            Number(
                                                                item.SELECTED
                                                            ) === 1 ? (

                                                                <FavoriteIcon

                                                                    sx={{

                                                                        fontSize: 17,

                                                                        color: "error.main"

                                                                    }}

                                                                />

                                                            ) : (

                                                                <FavoriteBorderIcon

                                                                    sx={{

                                                                        fontSize: 17,

                                                                        color: "error.main"

                                                                    }}

                                                                />

                                                            )
                                                        }

                                                    </IconButton>


                                                    <Typography

                                                        variant="caption"

                                                        color="text.secondary"

                                                    >

                                                        {item.LIKECNT || 0}

                                                    </Typography>

                                                </Stack>

                                            </Box>

                                        </Stack>

                                    </Box>

                                ))}

                            </Box>

                        )}


                        {/* ========================================
                            댓글 입력 영역
                        ======================================== */}

                        <Box sx={{ mt: 2 }}>

                            <TextField

                                label="댓글을 입력하세요"

                                placeholder="맛집에 대한 의견을 남겨주세요."

                                fullWidth

                                multiline

                                minRows={3}

                                maxRows={6}

                                value={comment}

                                disabled={
                                    loading ||
                                    actionLoading ||
                                    !currentUserId
                                }

                                onChange={e => {

                                    setComment(e.target.value);

                                }}

                            />


                            <Button

                                variant="contained"

                                fullWidth

                                endIcon={<SendIcon />}

                                disabled={

                                    !comment.trim() ||

                                    loading ||

                                    actionLoading ||

                                    !currentUserId

                                }

                                onClick={addComment}

                                sx={{ mt: 1 }}

                            >

                                댓글 등록

                            </Button>

                        </Box>

                    </Box>

                </Stack>

            </DialogContent>


            {/* ========================================
                다이얼로그 하단 버튼 영역
            ======================================== */}

            <DialogActions>

                <Button onClick={onClose}>

                    닫기

                </Button>

            </DialogActions>

        </Dialog>

    );

}

export default FeedDetailDialog;