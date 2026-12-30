import {
  TextField, Button, Container, Typography, Stack, InputLabel,
  FormControl, Select, MenuItem, Box,
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { useEffect, useRef, useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router';
import StarRating from "./StarRating";

import {
  Map,
  MapMarker,
} from "react-kakao-maps-sdk";

import useKakaoLoader from "../hooks/useKakaoLoader";

function Register() {


  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [attach, setAttach] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [position, setPosition] = useState(null);
  const [address, setAddress] = useState("");
  const [roadAddress, setRoadAddress] = useState("");
  const requestId = useRef(0);
  const [keyword, setKeyword] = useState("");
  const [center, setCenter] = useState({
    lat: 33.5563,
    lng: 126.79581
  });
  const [rating, setRating] = useState(0);

  useKakaoLoader();

  const navigate = useNavigate();


  const searchAddress = (lat, lng) => {
    const id = ++requestId.current;
    const geocoder = new window.kakao.maps.services.Geocoder();

    setAddress("");
    setRoadAddress("");

    geocoder.coord2Address(lng, lat, (result, status) => {
      if (id !== requestId.current) return;

      if (status === window.kakao.maps.services.Status.OK && result.length > 0) {
        setAddress(result[0].address?.address_name || "");

        setRoadAddress(result[0].road_address?.address_name || "");
      } else {
        setAddress("주소를 찾을 수 없습니다");
        setRoadAddress("");
      }
    });
  };

  const searchLocation = () => {
    if (!keyword.trim()) {
      alert("검색할 주소를 입력해주세요");
      return;
    }

    const id = ++requestId.current;
    const geocoder = new window.kakao.maps.services.Geocoder();

    geocoder.addressSearch(keyword.trim(), (result, status) => {
      if (id !== requestId.current) {
        return;
      }

      if (status === window.kakao.maps.services.Status.OK && result.length > 0) {
        const lat = Number(result[0].y);
        const lng = Number(result[0].x);

        setCenter({
          lat: lat,
          lng: lng
        });

        setPosition({
          lat: lat,
          lng: lng
        });

        setAddress(result[0].address?.address_name || "");
        setRoadAddress(result[0].road_address?.address_name || "");

        console.log(`주소 검색 결과`, result);

      } else {
        alert("주소를 찾을 수 없습니다.");
      }
    });
  };

  const handleSubmit = () => {
    console.log(category, title, content, attach);


    if (!category || !title.trim() || !content.trim()) {
      alert("값을 입력해주세요");
      return;
    }

    if (!position) {
      alert("주소를 검색하거나 지도에서 위치를 선택해주세요");
      return;
    }

    if (rating === 0) {
      alert("별점을 선택해주세요.");
      return;
    }


    const formData = new FormData();


    const token = localStorage.getItem("token"); // 로컬 스토리지에서 토큰 꺼내기
    const dToken = jwtDecode(token); // 디코딩

    formData.append("category", category);
    formData.append("title", title);
    formData.append("content", content);
    formData.append("userId", dToken.userId);

    formData.append("lat", position.lat);
    formData.append("lng", position.lng);

    formData.append("addr", address);
    formData.append("roadAddr", roadAddress);

    formData.append("rating", rating);

    if (attach) {
      for (let file of attach) {
        formData.append("file", file);
      }
    }

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/register`, {
      method: "post",
      body: formData
    })
      .then(res => res.json())
      .then(json => {
        console.log(json);
        if (json.success === true) {
          alert("등록 성공");
          navigate("/feed");
        }
      });
  };

  useEffect(() => {

    fetch(`${import.meta.env.VITE_SERVER_URL}/feed/category`)
      .then(res => res.json())
      .then(data => {
        setCategoryList(data.cateList);
      });
  }, []);

  return (
    <Container maxWidth="sm" disableGutters>
      <Stack spacing={2.5}>
        <Typography variant="h4" textAlign="center">
          등록
        </Typography>

        <FormControl fullWidth>
          <InputLabel id="category-label">카테고리</InputLabel>
          <Select labelId="category-label" id="category" defaultValue="" label="카테고리" value={category} onChange={e => setCategory(e.target.value)}>
            {categoryList.length > 0 && categoryList.map(cateItem => (
              <MenuItem value={cateItem.CATE_ID}>{cateItem.CATE_LABEL}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField label="제목" fullWidth value={title} onChange={e => setTitle(e.target.value)} />
        <TextField label="내용" fullWidth multiline rows={4} value={content} onChange={e => setContent(e.target.value)} />

        <Box sx={{ mb: 3 }}>
          <Typography sx={{ mb: 1, fontWeight: 600 }}>
            맛집 별점
          </Typography>

          <StarRating
            rating={rating}
            setRating={setRating}
          />
        </Box>

        <Stack direction="row" spacing={1}>

          <TextField
            label="주소 검색"
            placeholder="도로명 또는 지번 주소를 입력하세요"
            fullWidth
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            onKeyDown={e => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing
              ) {
                searchLocation();
              }
            }}
          />

          <Button
            variant="contained"
            onClick={searchLocation}
            sx={{ minWidth: 80 }}
          >
            검색
          </Button>

        </Stack>

        <Map
          center={center}
          style={{ width: "100%", height: "360px" }}
          level={3}
          onClick={(_, event) => {
            const latlng = event.latLng;
            console.log(latlng);
            setPosition({
              lat: latlng.getLat(),
              lng: latlng.getLng()
            });

            searchAddress(latlng.getLat(), latlng.getLng());
          }}
        >
          {position && (
            <MapMarker position={position ?? { lat: 33.55635, lng: 126.795841 }} />
          )}

        </Map>

        <TextField
          label="지번 주소"
          fullWidth
          value={address}
          slotProps={{
            input: {
              readOnly: true
            }
          }}
        />

        <TextField
          label="도로명 주소"
          fullWidth
          value={roadAddress}
          slotProps={{
            input: {
              readOnly: true
            }
          }}
        />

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
