import {
  Container,
  Typography,
  Box,
  Avatar,
  Grid,
  Paper,
  Stack,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  IconButton
} from '@mui/material';

import CloseIcon from '@mui/icons-material/Close';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';

import { useEffect, useState } from 'react';
import { jwtDecode } from 'jwt-decode';

function MyPage() {

  const [user, setUser] = useState({});
  const [profileLoading, setProfileLoading] = useState(false);
  const [followOpen, setFollowOpen] = useState(false);
  const [followType, setFollowType] = useState("followers");
  const [followList, setFollowList] = useState([]);
  const [followLoading, setFollowLoading] = useState(false);
  const [followError, setFollowError] = useState("");

  const serverUrl = import.meta.env.VITE_SERVER_URL;

  const token = localStorage.getItem("token");

  let dToken = null;

  try {
    dToken = token ? jwtDecode(token) : null;
  } catch (error) {
    console.error("토큰 디코딩 실패", error);
  }

  const userId = dToken?.userId;


  // ========================================
  // 1. 회원 정보 조회
  // ========================================

  const getUserInfo = async () => {

  if (!userId) {
    console.log("회원 아이디가 없습니다.");
    return;
  }

  try {

    console.log("조회할 회원 아이디:", userId);

    const res = await fetch(
      `${serverUrl}/user/${encodeURIComponent(userId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    console.log("응답 상태:", res.status);

    const json = await res.json();

    console.log("회원 정보 조회 결과:", json);

    if (!res.ok || !json.info) {
      throw new Error(json.message || "회원 정보 조회 실패");
    }

    setUser(json.info);

    console.log("프로필 이미지 경로:", json.info.PROFILE_IMG);

  } catch (error) {

    console.error("회원 정보 조회 오류:", error);

  }

};

  // ========================================
  // 2. 팔로워 / 팔로잉 목록 조회
  // ========================================

  const getFollowList = async (type) => {

    const res = await fetch(
      `${serverUrl}/follow/${type}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const json = await res.json();

    if (!res.ok || !json.success) {

      throw new Error(
        json.message || "목록 조회 실패"
      );

    }

    if (type === "followers") {

      setFollowList(json.followerList || []);

    } else {

      setFollowList(json.followingList || []);

    }

  };


  // ========================================
  // 3. 팔로우 모달창 열기
  // ========================================

  const openFollowDialog = async (type) => {

    setFollowType(type);
    setFollowList([]);
    setFollowError("");
    setFollowOpen(true);
    setFollowLoading(true);

    try {

      await getFollowList(type);

    } catch (error) {

      setFollowError(error.message);

    } finally {

      setFollowLoading(false);

    }

  };


  // ========================================
  // 4. 팔로우 모달창 닫기
  // ========================================

  const closeFollowDialog = () => {

    if (followLoading) {
      return;
    }

    setFollowOpen(false);
    setFollowList([]);
    setFollowError("");

  };


  // ========================================
  // 5. 언팔로우
  // ========================================

  const unfollow = async (targetUserId) => {

    if (followLoading) {
      return;
    }

    if (!window.confirm("팔로우를 취소하시겠습니까?")) {
      return;
    }

    setFollowLoading(true);

    try {

      const res = await fetch(
        `${serverUrl}/follow/${encodeURIComponent(targetUserId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const json = await res.json();

      if (res.ok && json.success) {

        // 팔로잉 목록 갱신
        await getFollowList("following");

        // 회원 정보 갱신
        await getUserInfo();

      } else {

        alert(json.message || "팔로우 취소 실패");

      }

    } catch (error) {

      console.error("언팔로우 오류:", error);
      alert("처리 중 오류가 발생했습니다.");

    } finally {

      setFollowLoading(false);

    }

  };


  // ========================================
  // 프로필 이미지 등록 및 변경
  // ========================================

  const changeProfileImage = async (e) => {

    // 1. 선택한 파일 가져오기
    const file = e.target.files?.[0];

    // 같은 파일을 다시 선택할 수 있도록 초기화
    e.target.value = "";

    if (!file || profileLoading) {
      return;
    }

    // 2. 이미지 형식 검사
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

      alert("JPG, PNG, WEBP 이미지만 등록할 수 있습니다.");

      return;

    }

    // 3. 파일 크기 검사
    if (file.size > 5 * 1024 * 1024) {

      alert("이미지는 5MB 이하만 등록할 수 있습니다.");

      return;

    }

    // 4. FormData 생성
    const formData = new FormData();

    formData.append("profileImage", file);

    setProfileLoading(true);

    try {

      // 5. 백엔드 API 호출
      const res = await fetch(
        `${serverUrl}/user/profile-image`,
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`
          },

          body: formData
        }
      );

      const json = await res.json();

      if (!res.ok || !json.success) {

        alert(json.message || "이미지 등록에 실패했습니다.");

        return;

      }

      // 6. 화면의 프로필 이미지 변경
      setUser(prev => ({
        ...prev,
        PROFILE_IMG: json.profileImg
      }));

      alert("프로필 이미지가 변경되었습니다.");

    } catch (error) {

      console.error("프로필 이미지 변경 오류:", error);

      alert("이미지 변경 중 오류가 발생했습니다.");

    } finally {

      setProfileLoading(false);

    }

  };


  // ========================================
  // 6. 페이지 접속 시 회원 정보 조회
  // ========================================

  useEffect(() => {

    getUserInfo().catch(console.error);

  }, [userId]);


  if (!userId) {

    return (
      <Typography>
        로그인 후 이용해주세요.
      </Typography>
    );

  }


  return (

    <Container maxWidth="md" disableGutters>

      <Paper
        elevation={3}
        sx={{
          p: { xs: 2, sm: 3 },
          borderRadius: 3
        }}
      >

        {/* 프로필 영역 */}

        <Stack
          spacing={1}
          alignItems="center"
          sx={{ mb: 3 }}
        >

          <Box sx={{ position: "relative" }}>

            {/* 프로필 이미지 */}
            <Avatar
              alt="프로필 이미지"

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

            {/* 프로필 이미지 변경 버튼 */}
            <IconButton

              component="label"

              aria-label="프로필 이미지 변경"

              disabled={profileLoading}

              sx={{
                position: "absolute",
                right: 0,
                bottom: 5,

                bgcolor: "primary.main",
                color: "white",

                width: 34,
                height: 34,

                border: "2px solid white",

                "&:hover": {
                  bgcolor: "primary.dark"
                }
              }}

            >

              <PhotoCameraIcon sx={{ fontSize: 18 }} />

              <input
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={changeProfileImage}
                disabled={profileLoading}
              />

            </IconButton>

          </Box>

          <Typography
            variant="caption"
            color="primary"
          >
            {profileLoading
              ? "이미지 등록 중..."
              : "프로필 사진 변경"}
          </Typography>

          <Typography variant="h5">
            {user.NAME}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            @{user.USERID}
          </Typography>

        </Stack>


        {/* 팔로워 / 팔로잉 / 게시물 수 */}

        <Grid container spacing={2} textAlign="center">

          {/* 팔로워 */}

          <Grid size={4}>

            <Button
              fullWidth
              color="inherit"
              disabled={followLoading}
              onClick={() => openFollowDialog("followers")}
              sx={{
                display: "flex",
                flexDirection: "column",
                borderRadius: 2,
                py: 1
              }}
            >

              <Typography
                variant="body1"
                fontWeight="medium"
              >
                팔로워
              </Typography>

              <Typography
                variant="h6"
                fontWeight={700}
              >
                {user.FOLLOWER ?? 0}
              </Typography>

            </Button>

          </Grid>


          {/* 팔로잉 */}

          <Grid size={4}>

            <Button
              fullWidth
              color="inherit"
              disabled={followLoading}
              onClick={() => openFollowDialog("following")}
              sx={{
                display: "flex",
                flexDirection: "column",
                borderRadius: 2,
                py: 1
              }}
            >

              <Typography
                variant="body1"
                fontWeight="medium"
              >
                팔로잉
              </Typography>

              <Typography
                variant="h6"
                fontWeight={700}
              >
                {user.FOLLOWING ?? 0}
              </Typography>

            </Button>

          </Grid>


          {/* 게시물 */}

          <Grid size={4}>

            <Box sx={{ py: 1 }}>

              <Typography
                variant="body1"
                fontWeight="medium"
              >
                게시물
              </Typography>

              <Typography
                variant="h6"
                fontWeight={700}
              >
                {user.CNT ?? 0}
              </Typography>

            </Box>

          </Grid>

        </Grid>


        {/* 자기소개 */}

        <Box sx={{ mt: 3 }}>

          <Typography variant="h6" gutterBottom>
            내 소개
          </Typography>

          <Typography variant="body1">
            {user.INTRO}
          </Typography>

        </Box>

      </Paper>


      {/* ========================================
          팔로워 / 팔로잉 모달창
          ======================================== */}

      <Dialog
        open={followOpen}
        onClose={closeFollowDialog}
        fullWidth
        maxWidth="xs"
      >

        <DialogTitle>

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >

            <Typography
              component="span"
              variant="h6"
              fontWeight={700}
            >

              {followType === "followers"
                ? "팔로워"
                : "팔로잉"}

              {" "}({followList.length})

            </Typography>

            <IconButton
              aria-label="닫기"
              onClick={closeFollowDialog}
              disabled={followLoading}
            >
              <CloseIcon />
            </IconButton>

          </Stack>

        </DialogTitle>


        <DialogContent dividers>

          {/* 데이터 조회 중 */}

          {followLoading && (

            <Typography
              textAlign="center"
              color="text.secondary"
              sx={{ py: 3 }}
            >
              처리 중입니다...
            </Typography>

          )}


          {/* 조회 실패 */}

          {!followLoading && followError && (

            <Typography
              color="error"
              textAlign="center"
              sx={{ py: 3 }}
            >
              {followError}
            </Typography>

          )}


          {/* 사용자 목록이 없을 경우 */}

          {!followLoading &&
            !followError &&
            followList.length === 0 && (

              <Typography
                textAlign="center"
                color="text.secondary"
                sx={{ py: 4 }}
              >

                {followType === "followers"
                  ? "아직 팔로워가 없습니다."
                  : "팔로잉한 사용자가 없습니다."}

              </Typography>

            )}


          {/* 사용자 목록 출력 */}

          <List disablePadding>

            {followList.map(item => (

              <ListItem
                key={item.USERID}
                divider
                disableGutters
                sx={{ gap: 1 }}
              >

                <ListItemAvatar>

                  <Avatar>
                    {item.NICKNAME?.charAt(0) ||
                      item.USERID?.charAt(0)}
                  </Avatar>

                </ListItemAvatar>


                <ListItemText

                  primary={
                    item.NICKNAME ||
                    item.NAME ||
                    item.USERID
                  }

                  secondary={`@${item.USERID}`}

                />


                {/* 팔로잉 목록에서만 언팔로우 표시 */}

                {followType === "following" && (

                  <Button
                    variant="outlined"
                    size="small"
                    disabled={followLoading}
                    onClick={() => unfollow(item.USERID)}
                    sx={{
                      whiteSpace: "nowrap",
                      flexShrink: 0
                    }}
                  >
                    언팔로우
                  </Button>

                )}

              </ListItem>

            ))}

          </List>

        </DialogContent>


        <DialogActions>

          <Button
            onClick={closeFollowDialog}
            disabled={followLoading}
          >
            닫기
          </Button>

        </DialogActions>

      </Dialog>

    </Container>

  );

}

export default MyPage;