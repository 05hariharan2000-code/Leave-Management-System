
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/authSlice";
import leaveReducer from "../features/leaveSlice";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        leave: leaveReducer
    }
});
