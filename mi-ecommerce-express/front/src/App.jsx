// React Router: define qué componente se renderiza para cada URL. StoreProvider comparte el estado con las páginas.
import {Routes,Route} from "react-router-dom";
import Layout from "./components/Layout";
import {StoreProvider} from "./context/StoreContext";
import Catalog from "./views/Catalog";
import Detail from "./views/Detail";
import Cart from "./views/Cart";
import Login from "./views/Login";
import Admin from "./views/Admin";
import NotFound from "./views/NotFound";
import StudyGuide from "./views/StudyGuide";
import Academia from "./views/Academia";
import Profile from "./views/Profile";
import Purchases from "./views/Purchases";
import Favorites from "./views/Favorites";
export default function App(){return <StoreProvider><Routes><Route element={<Layout/>}><Route index element={<Catalog/>}/><Route path="products/:id" element={<Detail/>}/><Route path="cart" element={<Cart/>}/><Route path="login" element={<Login/>}/><Route path="admin" element={<Admin/>}/><Route path="guia" element={<StudyGuide/>}/><Route path="perfil" element={<Profile/>}/><Route path="estudiar" element={<Academia/>}/><Route path="mis-compras" element={<Purchases/>}/><Route path="historial" element={<Purchases history/>}/><Route path="favoritos" element={<Favorites/>}/><Route path="*" element={<NotFound/>}/></Route></Routes></StoreProvider>}
