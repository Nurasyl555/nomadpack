import { configureStore } from "@reduxjs/toolkit";
import expeditionsReducer from "./expeditionsSlice.js";

export const store = configureStore({
  reducer: {
    expeditions: expeditionsReducer
  }
});
