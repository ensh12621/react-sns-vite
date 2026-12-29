import {
  TextField, Button, Container, Typography, Stack, InputLabel,
  FormControl, Select, MenuItem, Box,
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router';

function Register() {


  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [attach, setAttach] = useState([]);

  const navigate = useNavigate();


  const handleSubmit = () => {
    console.log(category, title, content, attach);
    
  
    if(!category || !title.trim() || !content.trim()){
      alert("값을 입력해주세요");
      return;
    }

    const formData = new FormData();


    const token = localStorage.getItem("token"); // 로컬 스토리지에서 토큰 꺼내기
    const dToken = jwtDecode(token); // 디코딩

    formData.append("category", category);
    formData.append("title", title);
    formData.append("content", content);
    formData.append("userId", dToken.userId);

    if(attach){
      for(let file of attach){
        formData.append("file", file);
      }
    }

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/register`, {
      method:"post",
      body: formData
    })
      .then(res => res.json())
      .then(json => {
        console.log(json);
        if(json.success === true){
          alert("등록 성공");
          navigate("/feed");
        }
      });


  };
  

  return (
    <Container maxWidth="sm" disableGutters>
      <Stack spacing={2.5}>
        <Typography variant="h4" textAlign="center">
          등록
        </Typography>

        <FormControl fullWidth>
          <InputLabel id="category-label">카테고리</InputLabel>
          <Select labelId="category-label" id="category" defaultValue="" label="카테고리" value={category} onChange={e => setCategory(e.target.value)}>
            <MenuItem value={1}>일상</MenuItem>
            <MenuItem value={2}>여행</MenuItem>
            <MenuItem value={3}>음식</MenuItem>
          </Select>
        </FormControl>

        <TextField label="제목" fullWidth value={title} onChange={e => setTitle(e.target.value)} />
        <TextField label="내용" fullWidth multiline rows={4} value={content} onChange={e => setContent(e.target.value)}/>

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
          <PhotoCamera color="primary" />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="label" htmlFor="file-upload" variant="body2" sx={{ display: 'block', mb: 1 }}>
              첨부할 파일 선택
            </Typography>
            <Box
              component="input"
              id="file-upload"
              type="file"
              accept="image/*"
              multiple
              onChange={e => setAttach(Array.from(e.target.files))}
              sx={{
                width: '100%',
                font: 'inherit',
                color: 'text.secondary',
                '&::file-selector-button': {
                  font: 'inherit',
                  border: '1px solid',
                  borderColor: 'primary.main',
                  borderRadius: 1,
                  color: 'primary.main',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  p: 1,
                  mr: 1,
                },
              }}
            />
          </Box>
        </Stack>

        <Button variant="contained" fullWidth onClick={handleSubmit}>
          등록하기
        </Button>
      </Stack>
    </Container>
  );
}

export default Register;
