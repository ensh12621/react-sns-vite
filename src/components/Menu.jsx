import { Drawer, List, ListItem, ListItemButton, ListItemText, Typography, ListItemIcon } from '@mui/material';
import { Home, Add, AccountCircle } from '@mui/icons-material';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link, useLocation, useNavigate } from 'react-router';
import MapIcon from '@mui/icons-material/Map';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';

function Menu() {
  const location = useLocation();
  const navigate = useNavigate();

  const token = localStorage.getItem("token"); // 로컬 스토리지에서 토큰 꺼내기

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/")
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: { xs: 64, sm: 240 },
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: { xs: 64, sm: 240 },
          boxSizing: 'border-box',
        },
      }}
    >
      <Typography variant="h6" sx={{ p: 2, textAlign: { xs: 'center', sm: 'left' } }}>
        <Typography component="span" variant="inherit" sx={{ display: { xs: 'inline', sm: 'none' }, fontSize: 14 }}></Typography>
        <Typography component="span" variant="inherit" sx={{ display: { xs: 'none', sm: 'inline' } }}>Tablelog 테이블로그</Typography>
      </Typography>

      <List component="nav" aria-label="SNS 메뉴">
        <ListItem disablePadding>
          <ListItemButton component={Link} to="/feed" selected={location.pathname === '/feed'} aria-label="피드">
            <ListItemIcon sx={{ minWidth: { xs: 0, sm: 56 } }}><Home /></ListItemIcon>
            <ListItemText primary="피드" sx={{ display: { xs: 'none', sm: 'block' } }} />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton component={Link} to="/register" selected={location.pathname === '/register'} aria-label="등록">
            <ListItemIcon sx={{ minWidth: { xs: 0, sm: 56 } }}><Add /></ListItemIcon>
            <ListItemText primary="등록" sx={{ display: { xs: 'none', sm: 'block' } }} />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton component={Link} to="/find" selected={location.pathname === '/find'} aria-label="주변찾기">
            <ListItemIcon sx={{ minWidth: { xs: 0, sm: 56 } }}><MapIcon /></ListItemIcon>
            <ListItemText primary="주변찾기" sx={{ display: { xs: 'none', sm: 'block' } }} />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton component={Link} to="/mypage" selected={location.pathname === '/mypage'} aria-label="마이페이지">
            <ListItemIcon sx={{ minWidth: { xs: 0, sm: 56 } }}><AccountCircle /></ListItemIcon>
            <ListItemText primary="마이페이지" sx={{ display: { xs: 'none', sm: 'block' } }} />
          </ListItemButton>
        </ListItem>
        {(token !== undefined && token !== null) && (
          <>
            
            <ListItemButton
              selected={location.pathname === "/bookmark"}
              onClick={() => navigate("/bookmark")}
            >
              <ListItemIcon>
                <BookmarkBorderIcon />
              </ListItemIcon>

              <ListItemText primary="저장한 맛집" />

            </ListItemButton>

            <ListItem disablePadding>
              <ListItemButton component={Link} aria-label="로그아웃">
                <ListItemIcon sx={{ minWidth: { xs: 0, sm: 56 } }}><LogoutIcon /></ListItemIcon>
                <ListItemText primary="로그아웃" sx={{ display: { xs: 'none', sm: 'block' } }} onClick={handleLogout} />
              </ListItemButton>
            </ListItem>
          </>
        )}


      </List>
    </Drawer>
  );
}

export default Menu;
