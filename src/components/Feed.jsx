import { useEffect, useState } from 'react';
import {
  Typography, Container, Box, Card, CardActionArea, CardMedia, CardContent,
  Dialog, DialogTitle, DialogContent, IconButton, DialogActions, Button,
  TextField, List, ListItem, ListItemText, ListItemAvatar, Avatar, Stack,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { jwtDecode } from 'jwt-decode';
import { useNavigate, useLocation } from 'react-router';
import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import PlaceIcon from '@mui/icons-material/Place';
import { Place } from '@mui/icons-material';
import StarRating from "./StarRating";
import { Chip } from "@mui/material";
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import { Tabs, Tab } from '@mui/material';

function Feed() {
  const [selectedFeed, setSelectedFeed] = useState(null);
  const [feedList, setFeedList] = useState([]);
  const [commentList, setCommentList] = useState([]);
  const [comment, setComment] = useState("");
  const [favorite, setFavorite] = useState(false);

  const [likedCountFeed, setLikedCountFeed] = useState(0);

  const [feedLiked, setFeedLiked] = useState(false);

  const navigate = useNavigate();

  const [categoryList, setCategoryList] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(0);

  const [bookmarkList, setBookmarkList] = useState([]);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  const [followingList, setFollowingList] = useState([]);
  // 팔로우 처리 중인지 확인
  const [followLoading, setFollowLoading] = useState(false);
  // 전체 피드 또는 팔로잉 피드
  const [feedType, setFeedType] = useState("all");

  const serverUrl = import.meta.env.VITE_SERVER_URL;

  const location = useLocation();
  const isBookmarkPage = location.pathname === "/bookmark";

  const token = localStorage.getItem("token"); // 로컬 스토리지에서 토큰 꺼내기
  const dToken = jwtDecode(token); // 디코딩

  if (!token) {
    alert("로그인 후 이용해주세요");
    navigate("/");
  }

  function handleClose() {
    setSelectedFeed(null);
  }

  function changeCommentLike(e, commentId, kind) {
    setFavorite(!favorite);
    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/comment/like`, {
      method: "post",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        commentId,
        kind,
        userId: dToken.userId
      })
    })
      .then(res => res.json())
      .then(data => {
        getCommentList(selectedFeed.ID);
        //console.log(data);
      });

  }

  useEffect(() => {

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/${dToken}`)
      .then(res => res.json())
      .then(json => {
        console.log(json);
        setFeedList(json.list);
      });
  }, []);

  const addRpely = feedId => {
    const params = {
      content: comment,
      userId: dToken.userId,
      feedId: feedId
    };

    //console.log('data => ' + params);

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/comment`, {
      method: "post",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(params)
    })
      .then(res => res.json())
      .then(json => {
        //console.log(json);
        alert(json.message);
        if (json.success) {
          setComment("");
          getCommentList(selectedFeed.ID);
        }
      });


  };

  const getFollowingList = async () => {

    const token = localStorage.getItem("token");

    if (!token) {
      return;
    }

    try {

      const res = await fetch(
        `${import.meta.env.VITE_SERVER_URL}/follow/following`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await res.json();

      if (res.ok && data.success) {

        setFollowingList(
          data.followingList.map(item => item.FOLLOWING_ID)
        );

      }

    } catch (error) {

      console.error("팔로잉 목록 조회 오류:", error);

    }

  };

  const changeFollow = async (targetUserId) => {

    if (followLoading) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("로그인 후 이용해주세요.");
      return;
    }

    // 이미 팔로우한 사용자인지 확인
    const isFollowing = followingList.includes(targetUserId);

    setFollowLoading(true);

    try {

      let res;

      if (isFollowing) {

        // 팔로우 취소
        res = await fetch(
          `${import.meta.env.VITE_SERVER_URL}/follow/${encodeURIComponent(targetUserId)}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

      } else {

        // 팔로우 등록
        res = await fetch(
          `${import.meta.env.VITE_SERVER_URL}/follow`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              targetUserId: targetUserId
            })
          }
        );

      }

      const data = await res.json();

      if (res.ok && data.success) {

        // 변경된 팔로잉 목록 다시 조회
        await getFollowingList();

      } else {

        alert(data.message || "팔로우 처리 실패");

      }

    } catch (error) {

      console.error("팔로우 처리 오류:", error);
      alert("오류가 발생했습니다.");

    } finally {

      setFollowLoading(false);

    }

  };

  useEffect(() => {

    getFollowingList();

  }, []);

  const getCommentList = (feedId) => {
    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/comment?feedId=${feedId}&userId=${dToken.userId}`)
      .then(res => res.json())
      .then(json => {
        //console.log("json.commentList()...");
        //console.log(json.commentList);
        setCommentList(json.commentList);
      })
  };

  const changeFeedLike = async (selectedFeed, kind) => {

    if (!selectedFeed) {
      return;
    }

    const params = {
      feedId: selectedFeed.ID,
      userId: dToken.userId,
      kind: kind
    };

    //console.log("좋아요 요청:", params);

    try {

      const res = await fetch(`${serverUrl}/feed/like`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(params)
      });

      const data = await res.json();

      //console.log("좋아요 처리 결과:", data);

      if (res.ok && data.success) {

        // DB에서 좋아요 여부 다시 조회
        await checkFavoriteFeed(selectedFeed);
        loadFavoriteCount(selectedFeed);
      } else {

        alert(data.message || "좋아요 처리 실패");

      }

    } catch (error) {

      console.error("좋아요 처리 오류:", error);

    }


  };

  const checkFavoriteFeed = async (selectedFeed) => {

    if (!selectedFeed) {
      setFeedLiked(false);
      return;
    }

    try {

      const res = await fetch(
        `${serverUrl}/feed/retrieve-like`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            feedId: selectedFeed.ID,
            userId: dToken.userId
          })
        }
      );

      const data = await res.json();

      //console.log("피드 좋아요 여부:", data.liked);

      if (res.ok && data.success) {

        setFeedLiked(data.liked === true);

      } else {

        setFeedLiked(false);

      }

    } catch (error) {

      console.error("좋아요 조회 오류:", error);
      setFeedLiked(false);

    }
  };

  const loadFavoriteCount = (selectedFeed) => {
    if (!selectedFeed) {
      return;
    }

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/load-fav-count-feed/${selectedFeed.ID}`)
      .then(res => res.json())
      .then(data => {
        //console.log(data);
        setLikedCountFeed(data.cnt);
      });
  };

  useEffect(() => {

    setFeedLiked(false);
    if (selectedFeed) {
      checkFavoriteFeed(selectedFeed);
      loadFavoriteCount(selectedFeed);
    }

  }, [selectedFeed]);


  const deleteFeed = async (feedId) => {

    if (!window.confirm("게시글을 삭제하시겠습니까?")) {
      return;
    }

    try {

      const res = await fetch(
        `${serverUrl}/feed/${feedId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await res.json();

      if (res.ok && data.success) {

        alert("게시글이 삭제되었습니다.");

        // 삭제한 게시글을 피드 목록에서 제거
        setFeedList(prev =>
          prev.filter(feed => feed.ID !== feedId)
        );

        // 상세보기 모달 닫기
        setSelectedFeed(null);

      } else {
        alert(data.message || "게시글 삭제 실패");
      }

    } catch (error) {

      console.error("게시글 삭제 오류:", error);
      alert("서버 오류가 발생했습니다.");

    }
  };

  const getBookmarkList = async () => {

    try {

      const res = await fetch(
        `${serverUrl}/feed/bookmark`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await res.json();

      if (res.ok && data.success) {

        const ids = data.bookmarkList.map(item =>
          Number(item.FEEDID)
        );

        setBookmarkList(ids);

      }

    } catch (error) {
      console.error("북마크 조회 오류:", error);
    }
  };


  const changeBookmark = async (feedId) => {

    if (bookmarkLoading) {
      return;
    }

    feedId = Number(feedId);

    const isBookmarked = bookmarkList.includes(feedId);

    setBookmarkLoading(true);

    try {

      let res;

      // 이미 북마크한 게시글이면 삭제
      if (isBookmarked) {

        res = await fetch(
          `${serverUrl}/feed/bookmark/${feedId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

      } else {

        // 북마크하지 않은 게시글이면 등록
        res = await fetch(
          `${serverUrl}/feed/bookmark`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              feedId: feedId
            })
          }
        );

      }

      const data = await res.json();

      if (res.ok && data.success) {

        await getBookmarkList();

      } else {

        alert(data.message || "북마크 처리 실패");

      }

    } catch (error) {

      console.error("북마크 처리 오류:", error);

    } finally {

      setBookmarkLoading(false);

    }
  };

  useEffect(() => {

    if (token) {
      getBookmarkList();
    }

  }, [token]);


  useEffect(() => {

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/category`)
      .then(res => res.json())
      .then(data => {
        setCategoryList(data.cateList);
      })
      .catch(error => {
        console.error("카테고리 조회 오류:", error);
      });

  }, []);

  const filteredFeedList = feedList.filter(feed => {

    // 1. 카테고리 조건
    const categoryMatch =
      selectedCategory === 0 ||
      Number(feed.CATE_ID) === selectedCategory;

    // 2. 북마크 조건
    const bookmarkMatch =
      !isBookmarkPage ||
      bookmarkList.includes(Number(feed.ID));

    // 3. 팔로잉 조건 (추가)
    const followingMatch =
      isBookmarkPage ||
      feedType === "all" ||
      followingList.includes(feed.USERID);

    // 모든 조건을 만족하는 게시글만 반환
    return categoryMatch &&
      bookmarkMatch &&
      followingMatch;

  });

  return (
    <Container maxWidth="xl" disableGutters>
      <Stack spacing={0.5} sx={{ mb: 3 }}>

        <Typography variant="h4" component="h1" fontWeight={700}>
          {isBookmarkPage ? "저장한 맛집" : "피드"}
        </Typography>

        {!isBookmarkPage && (
          <Tabs
            value={feedType}
            onChange={(e, newValue) => {
              setFeedType(newValue);
            }}
            sx={{
              borderBottom: 1,
              borderColor: "divider",
              mb: 1
            }}
          >
            <Tab label="전체 피드" value="all" />

            <Tab label="팔로잉 피드" value="following" />
          </Tabs>
        )}

        {/* 카테고리 버튼 영역 */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1,
            py: 2
          }}
        >

          {/* 전체 카테고리 버튼 */}
          <Chip
            label="전체"
            clickable
            color={selectedCategory === 0 ? "primary" : "default"}
            variant={selectedCategory === 0 ? "filled" : "outlined"}
            onClick={() => setSelectedCategory(0)}
          />

          {/* DB에서 가져온 카테고리 버튼 */}
          {categoryList.map(category => (

            <Chip
              key={category.CATE_ID}
              label={category.CATE_LABEL}
              clickable
              color={
                selectedCategory === Number(category.CATE_ID)
                  ? "primary"
                  : "default"
              }
              variant={
                selectedCategory === Number(category.CATE_ID)
                  ? "filled"
                  : "outlined"
              }
              onClick={() => {
                setSelectedCategory(Number(category.CATE_ID));
              }}
            />

          ))}

        </Box>

        {/* 필터링된 게시글 개수 */}
        <Typography variant="body2" color="text.secondary">
          게시물 {filteredFeedList.length}개
        </Typography>

      </Stack>



      {filteredFeedList.length === 0 && (
        <Box sx={{ py: 8, textAlign: "center" }}>

          <Typography color="text.secondary">

            {isBookmarkPage
              ? "해당 조건에 저장한 맛집이 없습니다."
              : feedType === "following"
                ? "해당 조건에 팔로잉 게시글이 없습니다."
                : "해당 카테고리에 등록된 게시글이 없습니다."
            }

          </Typography>

        </Box>
      )}



      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
          gap: { xs: 2, sm: 2.5 },
        }}
      >
        {filteredFeedList.map((feed) => (
          <Card
            key={feed.ID}
            variant="outlined"
            sx={{
              display: "flex",
              flexDirection: "column",
              position: "relative",
              borderRadius: 3,
              borderColor: 'divider',
              minWidth: 0,
              transition: 'box-shadow 0.2s, transform 0.2s',
              '&:hover': {
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.10)',
                transform: 'translateY(-3px)',
              },
            }}
          >

            <IconButton
              disabled={bookmarkLoading}
              aria-label="북마크"
              aria-pressed={bookmarkList.includes(Number(feed.ID))}
              onClick={() => changeBookmark(feed.ID)}
              sx={{
                position: "absolute",
                top: 10,
                right: 10,
                zIndex: 2,
                bgcolor: "rgba(255, 255, 255, 0.9)",
                boxShadow: 1,
                "&:hover": {
                  bgcolor: "#ffffff"
                }
              }}
            >
              {bookmarkList.includes(Number(feed.ID)) ? (

                <BookmarkIcon sx={{ color: "#1976d2" }} />

              ) : (

                <BookmarkBorderIcon sx={{ color: "#555" }} />

              )}
            </IconButton>

            <CardActionArea
              onClick={() => {
                getCommentList(feed.ID);
                setSelectedFeed(feed)
              }}
              sx={{
                //height: '100%',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
              }}
            >
              <Box sx={{ overflow: 'hidden', bgcolor: 'grey.100' }}>

                <CardMedia
                  component="img"
                  image={serverUrl + feed.IMGPATH}
                  alt={feed.TITLE}
                  loading="lazy"
                  decoding="async"
                  sx={{
                    width: '100%',
                    aspectRatio: '4 / 3',
                    objectFit: 'cover',
                    display: 'block',
                    transition: 'transform 0.3s',
                    '.MuiCardActionArea-root:hover &': { transform: 'scale(1.04)' },
                  }}
                />
              </Box>

              <CardContent sx={{ p: 2, minWidth: 0 }}>

                <Chip
                  label={feed.CATE_LABEL || "미분류"}
                  size="small"
                  sx={{
                    mb: 1,
                    bgcolor: "#f0f0f0",
                    fontWeight: 600
                  }}
                />

                <Typography variant="subtitle1" fontWeight={700} noWrap>
                  {feed.TITLE}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 0.5 }}>
                  {feed.CONTENT}
                </Typography>


                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"

                  onClick={(e) => {
                    e.stopPropagation();

                    navigate(
                      `/profile/${encodeURIComponent(feed.USERID)}`
                    );
                  }}

                  sx={{
                    my: 1,
                    cursor: "pointer",
                    width: "fit-content",

                    "&:hover": {
                      opacity: 0.75
                    }
                  }}
                >

                  <Avatar
                    src={
                      feed.PROFILE_IMG
                        ? `${import.meta.env.VITE_SERVER_URL}${feed.PROFILE_IMG}`
                        : undefined
                    }
                    alt={feed.USERID}
                    sx={{
                      width: 28,
                      height: 28
                    }}
                  />

                  <Typography
                    variant="body2"
                    sx={{
                      color: "primary.main",
                      fontWeight: 500
                    }}
                  >
                    {feed.USERID}
                  </Typography>

                </Stack>


                {/* 별점 표시 추가 */}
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
              </CardContent>
            </CardActionArea>

            {feed.USERID !== dToken?.userId && (


              <Box sx={{ px: 2, pb: 2 }}>

                <Button
                  fullWidth
                  size="small"
                  disabled={followLoading}

                  variant={
                    followingList.includes(feed.USERID)
                      ? "outlined"
                      : "contained"
                  }

                  startIcon={
                    followingList.includes(feed.USERID)
                      ? <PersonRemoveIcon />
                      : <PersonAddAlt1Icon />
                  }

                  onClick={() => changeFollow(feed.USERID)}
                >

                  {followingList.includes(feed.USERID)
                    ? "팔로잉"
                    : "팔로우"}

                </Button>

              </Box>

            )}
          </Card>
        ))}
      </Box>

      <Dialog
        open={selectedFeed !== null}
        onClose={handleClose}
        fullWidth
        maxWidth="lg"
        slotProps={{ paper: { sx: { borderRadius: 3 } } }}
      >
        <DialogTitle sx={{ pr: 6, fontWeight: 700 }}>

          <Chip
            label={selectedFeed?.CATE_LABEL || "미분류"}
            size="small"
            sx={{
              mr: 1,
              fontWeight: 600,
              bgcolor: "#f0f0f0"
            }}
          />

          {selectedFeed?.TITLE}

          <IconButton
            size="small"

            aria-label="피드 좋아요"
            aria-pressed={feedLiked}
            onClick={() => {
              changeFeedLike(
                selectedFeed,
                feedLiked ? "D" : "I"
              );
            }}
            sx={{ ml: 1 }}
          >

            {feedLiked ? (

              <Favorite
                sx={{
                  fontSize: 22,
                  color: "red"
                }}
              />

            ) : (

              <FavoriteBorder
                sx={{
                  fontSize: 22,
                  color: "red"
                }}
              />

            )}

            ({likedCountFeed})

          </IconButton>

          <IconButton
            onClick={handleClose}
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

        <DialogContent dividers>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {selectedFeed?.IMGPATH && (
                <Box
                  component="img"
                  src={`${import.meta.env.VITE_SERVER_URL}${selectedFeed.IMGPATH}`}
                  alt={selectedFeed.TITLE}
                  sx={{
                    display: 'block',
                    width: '100%',
                    maxHeight: '65vh',
                    objectFit: 'contain',
                    bgcolor: 'grey.100',
                    borderRadius: 2,
                  }}
                />
              )}
              <Typography variant="body1" sx={{ mt: 2 }} component="div">
                <PlaceIcon />
                <span style={{ display: "inline-block", transform: "translateY(-5px)" }}>
                  {selectedFeed?.ADDR}
                </span>
                <div style={{ marginBottom: "10px" }}></div>
                {selectedFeed?.CONTENT}
              </Typography>
            </Box>

            <Box sx={{ width: { xs: '100%', md: 300 }, flexShrink: 0 }}>
              <Typography variant="h6" fontWeight={700}>댓글</Typography>
              <List>
                {commentList.map((comment) => (
                  <ListItem key={comment.COMMENTID} disableGutters>
                    <ListItemAvatar>
                      <Avatar>{comment.USERID.charAt(0).toUpperCase()}</Avatar>
                    </ListItemAvatar>
                    <ListItemText primary={comment.CONTENT} secondary={
                      <>
                        {comment.USERID} | {comment.SELECTED == "1" ?
                          <Favorite sx={{ fontSize: 15, color: "red", cursor: "pointer" }} onClick={(e) => changeCommentLike(e, comment.COMMENTID, "D")} /> :
                          <FavoriteBorder sx={{ fontSize: 15, color: 'red', cursor: "pointer" }} onClick={(e) => changeCommentLike(e, comment.COMMENTID, "I")} />}
                        ({comment.LIKECNT})
                      </>
                    } />
                  </ListItem>
                ))}
              </List>

              <TextField label="댓글을 입력하세요" fullWidth value={comment} onChange={e => setComment(e.target.value)} />
              <Button variant="contained" sx={{ mt: 1 }} onClick={() => addRpely(selectedFeed.ID)}>
                댓글 추가
              </Button>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions>

          {selectedFeed?.USERID === dToken.userId && (
            <Button
              color="error"
              variant="outlined"
              startIcon={<DeleteOutlineIcon />}
              onClick={() => deleteFeed(selectedFeed.ID)}
            >
              삭제하기
            </Button>
          )}

          <Box sx={{ flexGrow: 1 }} />

          <Button onClick={handleClose}>
            닫기
          </Button>

        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default Feed;
