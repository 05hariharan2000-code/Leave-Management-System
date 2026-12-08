
import { createSlice } from "@reduxjs/toolkit";

const leaveSlice = createSlice({
    name: "leave",
    initialState: {
        leaves: [],
        balance: null
    },
    reducers: {
        setLeaves: (state, action) => {
            state.leaves = action.payload;
        },
        setBalance: (state, action) => {
            state.balance = action.payload;
        }
    }
});

export const { setLeaves, setBalance } = leaveSlice.actions;
export default leaveSlice.reducer;


//protected router used in route to access admin or emo portal//
