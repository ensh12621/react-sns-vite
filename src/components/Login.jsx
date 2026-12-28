import { TextField, Button, Container, Typography, Stack, Link } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';

function Login() {

  const [userId, setUserId] = useState("");
  const [userPwd, setUserPwd] = useState("");

  const navigate = useNavigate();

  const handleLogin = () => {

    if(!userId || !userPwd){
      alert("아디와 비밀번호를 모두 입력해주세요!");
      return;
    }

    fetch(`${import.meta.env.VITE_SERVER_URL}/user/login`, {
      method: "post",
      headers: {
        "Content-Type": "application/json",
      },
      body:JSON.stringify({
        userId, userPwd
      })
    })
      .then(res => res.json())
      .then(json => {
        console.log(json);
        if(json.success === true){
          localStorage.setItem("token", json.token);
          alert("로그인 성공");
          navigate("/feed");
        }else{
          alert(json.message);
        }
      });


  };

  return (
    <Container maxWidth="xs">
      <Stack spacing={2.5}>
        <Typography variant="h4" textAlign="center">
          로그인
        </Typography>

        <TextField label="아이디" autoComplete="아이디" fullWidth value={userId} onChange={e => setUserId(e.target.value)}/>
        <TextField label="비밀번호" type="password" autoComplete="비밀번호" fullWidth value={userPwd} onChange={e=>setUserPwd(e.target.value)} />

        <Button variant="contained" fullWidth onClick={handleLogin}>
          로그인
        </Button>

        <Typography variant="body2" textAlign="center">
          아직 회원이 아니신가요?{' '}
          <Link component={RouterLink} to="/join">
            회원가입
          </Link>
        </Typography>
      </Stack>
    </Container>
  );
}

export default Login;
