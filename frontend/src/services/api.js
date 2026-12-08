
import axios from "axios";
//Axios API instance//
const api = axios.create({
    baseURL: "http://localhost:5000/api"
});
//A request interceptor runs before every API //

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export default api;


//Axios API instance//