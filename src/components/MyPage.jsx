import { Container, Typography, Box, Avatar, Grid, Paper, Stack } from '@mui/material';

function MyPage() {
  return (
    <Container maxWidth="md" disableGutters>
      <Paper elevation={3} sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>

        <Stack spacing={1} alignItems="center" sx={{ mb: 3 }}>
          <Avatar
            alt="프로필 이미지"
            src="/images/breakfast.jpg"
            sx={{ width: 100, height: 100, mb: 1 }}
          />
          <Typography variant="h5">홍길동</Typography>
          <Typography variant="body2" color="text.secondary">@honggildong</Typography>
        </Stack>

        <Grid container spacing={2} textAlign="center">
          <Grid size={4}>
            <Typography variant="body1" fontWeight="medium">팔로워</Typography>
            <Typography variant="body1">150</Typography>
          </Grid>
          <Grid size={4}>
            <Typography variant="body1" fontWeight="medium">팔로잉</Typography>
            <Typography variant="body1">100</Typography>
          </Grid>
          <Grid size={4}>
            <Typography variant="body1" fontWeight="medium">게시물</Typography>
            <Typography variant="body1">50</Typography>
          </Grid>
        </Grid>

        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" gutterBottom>내 소개</Typography>
          <Typography variant="body1">
            안녕하세요! SNS를 통해 친구들과 소통하고 있습니다. 사진과 일상을 공유하는 것을 좋아해요.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}

export default MyPage;
