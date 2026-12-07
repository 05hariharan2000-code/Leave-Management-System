
import { createSlice } from "@reduxjs/toolkit";

// Get employee details safely from localStorage
let storedEmployee = null;

try {
    storedEmployee = JSON.parse(localStorage.getItem("employee"));
} catch {
    localStorage.removeItem("employee");
}

const authSlice = createSlice({
    name: "auth",

    initialState: {
        token: localStorage.getItem("token") || null,
        employee: storedEmployee
    },

    reducers: {
        loginSuccess: (state, action) => {
            state.token = action.payload.token;
            state.employee = action.payload.employee;

            localStorage.setItem("token", action.payload.token);
            localStorage.setItem(
                "employee",
                JSON.stringify(action.payload.employee)
            );
        },

        logout: (state) => {
            state.token = null;
            state.employee = null;

            localStorage.removeItem("token");
            localStorage.removeItem("employee");
        }
    }
});

export const { loginSuccess, logout } = authSlice.actions;

export default authSlice.reducer;
