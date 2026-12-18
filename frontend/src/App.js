import './App.css';
import './styles/tokens.css';
import FoodMenuRecipes from './myComponent.js/FoodMenuRecipes';
import DessertsMenu from './myComponent.js/DessertsMenu';
import { Route, Routes } from 'react-router-dom';
import Navbar from './myComponent.js/NavBar';
import EmployeesSchedule from './myComponent.js/EmployeesSchedule';
import MainPage from './myComponent.js/MainPage';
import Roles from './myComponent.js/roles';
import Announcements from './myComponent.js/Announcements';
import ScrollToTop from './myComponent.js/ScrollToTop';
import { useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import { registerSW } from './registerSW';
import Feedback from './myComponent.js/Feedback';

function App() {
  useEffect(() => { registerSW(); }, []);

  return (
    <AppProvider>
      <div style={{ padding: "20px", display: "flex", justifyContent: "center", alignItems: "center" }}>
        <div className='container'>
          <ScrollToTop />
          <Navbar />
          <Routes>
            <Route path='/' element={<MainPage />} />
            <Route path='/recipes' element={<FoodMenuRecipes />} />
            <Route path='/desserts' element={<DessertsMenu />} />
            <Route path='/employeesSchedule' element={<EmployeesSchedule />} />
            <Route path='/roles' element={<Roles />} />
            <Route path='/addes' element={<Announcements />} />
            <Route path='/feedback' element={<Feedback />} />
          </Routes>
        </div>
      </div>
    </AppProvider>
  );
}

export default App;
