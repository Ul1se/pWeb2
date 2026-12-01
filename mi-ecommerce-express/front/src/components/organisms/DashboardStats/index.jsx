import {useEffect,useState} from "react";
import {statsApi} from "../../../services/api";
// Efecto: vuelve a consultar métricas si cambia el catálogo.
export default function DashboardStats({token,revision}){
 const [stats,setStats]=useState(null),[error,setError]=useState("");
 useEffect(()=>{let active=true;setError("");statsApi.summary(token).then(data=>{if(active)setStats(data)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[token,revision]);
 return <section className="admin-list"><h2>Resumen del catálogo</h2>{error?<p role="alert">{error}</p>:stats?<div className="admin-row"><div><strong>{stats.totalProducts}</strong><small> Productos</small></div><div><strong>{stats.totalCategories}</strong><small> Categorías</small></div></div>:<p>Cargando estadísticas...</p>}</section>;
}