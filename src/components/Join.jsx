import { TextField, Button, Container, Typography, Stack, Link } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';

function Join() {

  const [userId, setUserId] = useState("");
  const [userPwd, setUserPwd] = useState("");
  const [userName, setUserName] = useState("");

  const navigate = useNavigate();

  const handleJoin = () => {
    console.log(userId, userPwd, userName);

    if(!userId.trim() || !userPwd.trim() || !userName.trim()){
      alert("모든 값을 채워주세요");
      return;
    }

    console.log(import.meta.env.VITE_SERVER_URL);
    fetch(`${import.meta.env.VITE_SERVER_URL}/user/join`, {
      method: "post",
      headers: {
        "Content-Type" : "application/json"
      },
      body:JSON.stringify({
        userId,
        userPwd,
        userName
      })
    }).then(res => res.json())
      .then(json => {
        console.log(json);
        if(json.success === true){
          alert("회원가입이 완료되었습니다");
          navigate("/");
        }
      });

  };

  return (
    <Container maxWidth="xs">
      <Stack spacing={2.5}>
        <Typography variant="h4" textAlign="center">
          회원가입
        </Typography>

        <TextField label="아이디" autoComplete="아이디" fullWidth value={userId} onChange={e => setUserId(e.target.value)} />
        <TextField label="비밀번호" type="password" autoComplete="비밀번호" fullWidth value={userPwd} onChange={e => setUserPwd(e.target.value)} />
        <TextField label="이름"  autoComplete="이름" fullWidth  value={userName} onChange={e => setUserName(e.target.value)}/>
        

        <Button variant="contained" fullWidth onClick={handleJoin}>
          회원가입
        </Button>

        <Typography variant="body2" textAlign="center">
          이미 회원이라면?{' '}
          <Link component={RouterLink} to="/">
            로그인
          </Link>
        </Typography>
      </Stack>
    </Container>
  );
}

export default Join;
