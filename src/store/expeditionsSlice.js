import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { gearApi } from "../services/gearApi.js";

export const fetchExpeditions = createAsyncThunk(
  "expeditions/fetchAll",
  async ({ userId = null } = {}, { signal, rejectWithValue }) => {
    try {
      return await gearApi.getExpeditions({ userId, signal });
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      return rejectWithValue(err?.message || "Failed to load expeditions.");
    }
  }
);

export const seedExpeditionsThunk = createAsyncThunk(
  "expeditions/seedStarter",
  async ({ userId = null } = {}, { rejectWithValue }) => {
    try {
      return await gearApi.seedStarterExpeditions({ userId });
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to load starter expeditions.");
    }
  }
);

export const createExpeditionThunk = createAsyncThunk(
  "expeditions/create",
  async ({ payload, userId = null }, { rejectWithValue }) => {
    try {
      return await gearApi.createExpedition(payload, { userId });
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to create expedition.");
    }
  }
);

export const updateExpeditionThunk = createAsyncThunk(
  "expeditions/update",
  async ({ id, payload, userId = null }, { rejectWithValue }) => {
    try {
      return await gearApi.updateExpedition(id, payload, { userId });
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to update expedition.");
    }
  }
);

export const deleteExpeditionThunk = createAsyncThunk(
  "expeditions/delete",
  async ({ id, userId = null }, { rejectWithValue }) => {
    try {
      await gearApi.deleteExpedition(id, { userId });
      return id;
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to delete expedition.");
    }
  }
);

export const packGearThunk = createAsyncThunk(
  "expeditions/packGear",
  async ({ expeditionId, gearId, userId = null }, { rejectWithValue }) => {
    try {
      return await gearApi.packGearToExpedition({ expeditionId, gearId, userId });
    } catch (err) {
      return rejectWithValue(err?.message || "Could not pack item.");
    }
  }
);

export const unpackGearThunk = createAsyncThunk(
  "expeditions/unpackGear",
  async ({ expeditionId, gearId, userId = null }, { rejectWithValue }) => {
    try {
      return await gearApi.unpackGearFromExpedition({ expeditionId, gearId, userId });
    } catch (err) {
      return rejectWithValue(err?.message || "Could not unpack item.");
    }
  }
);

export const completeExpeditionThunk = createAsyncThunk(
  "expeditions/complete",
  async ({ expeditionId, userId = null }, { rejectWithValue }) => {
    try {
      return await gearApi.completeExpedition({ expeditionId, userId });
    } catch (err) {
      return rejectWithValue(err?.message || "Could not complete expedition.");
    }
  }
);

const initialState = {
  items: [],
  loading: false,
  mutating: false,
  error: null,
  actionMessage: null,
  selectedExpeditionId: null,
  currentRequestId: null
};

const expeditionsSlice = createSlice({
  name: "expeditions",
  initialState,
  reducers: {
    setSelectedExpeditionId(state, action) {
      state.selectedExpeditionId = action.payload;
    },
    clearExpeditionFeedback(state) {
      state.error = null;
      state.actionMessage = null;
    }
  },
  extraReducers: (builder) => {
    const replaceUpdated = (state, updatedExp) => {
      const idx = state.items.findIndex((e) => e.id === updatedExp.id);
      if (idx !== -1) {
        state.items[idx] = updatedExp;
      }
    };

    builder
      .addCase(fetchExpeditions.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchExpeditions.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.items = action.payload;
        if (!state.selectedExpeditionId && action.payload.length > 0) {
          state.selectedExpeditionId = action.payload[0].id;
        } else if (
          state.selectedExpeditionId &&
          !action.payload.some((e) => e.id === state.selectedExpeditionId)
        ) {
          state.selectedExpeditionId = action.payload[0]?.id || null;
        }
      })
      .addCase(fetchExpeditions.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.loading = false;
        if (action.error?.name === "AbortError" || action.meta?.aborted) return;
        state.error = action.payload || action.error?.message || "Failed to load expeditions.";
      })
      .addCase(createExpeditionThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
        state.actionMessage = null;
      })
      .addCase(createExpeditionThunk.fulfilled, (state, action) => {
        state.mutating = false;
        state.items.unshift(action.payload);
        state.selectedExpeditionId = action.payload.id;
        state.actionMessage = `Expedition "${action.payload.title}" created.`;
      })
      .addCase(createExpeditionThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Failed to create expedition.";
      })
      .addCase(updateExpeditionThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(updateExpeditionThunk.fulfilled, (state, action) => {
        state.mutating = false;
        replaceUpdated(state, action.payload);
        state.actionMessage = `Expedition "${action.payload.title}" updated.`;
      })
      .addCase(updateExpeditionThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Failed to update expedition.";
      })
      .addCase(deleteExpeditionThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(deleteExpeditionThunk.fulfilled, (state, action) => {
        state.mutating = false;
        state.items = state.items.filter((e) => e.id !== action.payload);
        if (state.selectedExpeditionId === action.payload) {
          state.selectedExpeditionId = state.items[0]?.id || null;
        }
        state.actionMessage = "Expedition deleted and packed gear released.";
      })
      .addCase(deleteExpeditionThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Failed to delete expedition.";
      })
      .addCase(packGearThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(packGearThunk.fulfilled, (state, action) => {
        state.mutating = false;
        replaceUpdated(state, action.payload);
        state.actionMessage = `Gear packed into "${action.payload.title}". Readiness: ${action.payload.evaluation.readinessScore}%.`;
      })
      .addCase(packGearThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Could not pack gear.";
      })
      .addCase(unpackGearThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(unpackGearThunk.fulfilled, (state, action) => {
        state.mutating = false;
        replaceUpdated(state, action.payload);
        state.actionMessage = `Gear unpacked from "${action.payload.title}".`;
      })
      .addCase(unpackGearThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Could not unpack gear.";
      })
      .addCase(completeExpeditionThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(completeExpeditionThunk.fulfilled, (state, action) => {
        state.mutating = false;
        replaceUpdated(state, action.payload);
        state.actionMessage = `Expedition "${action.payload.title}" completed. Gear durability updated and returned to stock.`;
      })
      .addCase(completeExpeditionThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Could not complete expedition.";
      })
      .addCase(seedExpeditionsThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(seedExpeditionsThunk.fulfilled, (state, action) => {
        state.mutating = false;
        state.items = action.payload;
        state.selectedExpeditionId = action.payload[0]?.id || null;
        state.actionMessage = "Starter mountain expeditions loaded.";
      })
      .addCase(seedExpeditionsThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload || "Could not load starter expeditions.";
      });
  }
});

export const { setSelectedExpeditionId, clearExpeditionFeedback } =
  expeditionsSlice.actions;

export default expeditionsSlice.reducer;
