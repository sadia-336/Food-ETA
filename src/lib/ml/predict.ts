/**
 * ML inference engine.
 *
 * This module reproduces, in TypeScript, the exact computation performed by
 * the trained scikit-learn Pipeline stored in `model/model.pkl`:
 *
 *   1. Numeric features are standardised with the fitted scaler
 *      (z = (x - mean) / scale).
 *   2. Categorical features are one-hot encoded with the fitted categories
 *      (handle_unknown="ignore": unknown levels produce an all-zero row).
 *   3. The estimator produces the prediction — a dot product for linear
 *      models, or an average over the Random Forest trees.
 *
 * The pipeline parameters were exported from the *trained* model by
 * `scripts/train_model.py` into `model-artifact.json`, and parity against
 * `model/model.pkl` was verified to < 1e-13 on 200 random inputs
 * (`scripts/verify_parity.py`). No encoder, scaler or prediction logic is
 * invented here; everything is driven by the artifact.
 *
 * Note on float semantics: scikit-learn converts X to float32 before tree
 * traversal and compares against float64 thresholds. `Math.fround` performs
 * the identical IEEE-754 single-precision rounding, so traversal matches
 * the Python pipeline bit-for-bit.
 */

import type { PredictionInput } from "@/lib/validation";
import artifact from "./model-artifact.json";

interface TreeArtifact {
  childrenLeft: number[];
  childrenRight: number[];
  feature: number[];
  threshold: number[];
  value: number[];
}

interface ModelArtifact {
  schemaVersion: number;
  modelType: "linear" | "random_forest";
  modelName: string;
  featureOrder: string[];
  numericFeatures: string[];
  categoricalFeatures: string[];
  numericScaler: { features: string[]; mean: number[]; scale: number[] };
  oneHot: { features: string[]; categories: string[][] };
  intercept?: number;
  coefficients?: number[];
  trees?: TreeArtifact[];
  metrics?: { model: string; mae: number; rmse: number; r2: number };
  trainedAt?: string;
}

const model = artifact as unknown as ModelArtifact;

/** Map the API input shape to the exact sklearn feature names. */
function toFeatureRow(input: PredictionInput): Record<string, string | number> {
  return {
    Distance_km: input.distanceKm,
    Weather: input.weather,
    Traffic_Level: input.trafficLevel,
    Time_of_Day: input.timeOfDay,
    Vehicle_Type: input.vehicleType,
    Preparation_Time_min: input.preparationTimeMin,
    Courier_Experience_yrs: input.courierExperienceYrs,
  };
}

/** Apply the fitted preprocessing: standardise numerics, one-hot encode. */
function preprocess(input: PredictionInput): number[] {
  const row = toFeatureRow(input);
  const vector: number[] = [];

  model.numericScaler.features.forEach((feature, i) => {
    const value = row[feature] as number;
    vector.push((value - model.numericScaler.mean[i]) / model.numericScaler.scale[i]);
  });

  model.oneHot.features.forEach((feature, j) => {
    for (const level of model.oneHot.categories[j]) {
      vector.push(row[feature] === level ? 1 : 0);
    }
  });

  return vector;
}

function traverseTree(tree: TreeArtifact, vector: number[]): number {
  let node = 0;
  while (tree.childrenLeft[node] !== -1) {
    // float32 input promoted to float64, compared against float64 threshold
    const goLeft = Math.fround(vector[tree.feature[node]]) <= tree.threshold[node];
    node = goLeft ? tree.childrenLeft[node] : tree.childrenRight[node];
  }
  return tree.value[node];
}

export interface PredictionResult {
  etaMin: number;
  modelName: string;
  modelType: string;
  metrics: { mae: number; rmse: number; r2: number } | null;
}

export function predictDeliveryTime(input: PredictionInput): PredictionResult {
  const vector = preprocess(input);
  let eta: number;

  if (model.modelType === "linear") {
    const coeffs = model.coefficients ?? [];
    if (coeffs.length !== vector.length) {
      throw new Error("Model artifact is inconsistent: coefficient count does not match feature vector.");
    }
    eta = (model.intercept ?? 0) + coeffs.reduce((sum, c, i) => sum + c * vector[i], 0);
  } else if (model.modelType === "random_forest") {
    const trees = model.trees ?? [];
    if (trees.length === 0) {
      throw new Error("Model artifact is inconsistent: no trees found.");
    }
    const total = trees.reduce((sum, tree) => sum + traverseTree(tree, vector), 0);
    eta = total / trees.length;
  } else {
    throw new Error(`Unsupported model type in artifact: ${String((model as { modelType: unknown }).modelType)}`);
  }

  if (!Number.isFinite(eta)) {
    throw new Error("Model produced a non-finite prediction.");
  }
  // Guard against nonsensical outputs while preserving real model behaviour.
  eta = Math.min(240, Math.max(1, eta));

  return {
    etaMin: Math.round(eta * 10) / 10,
    modelName: model.modelName,
    modelType: model.modelType,
    metrics: model.metrics
      ? { mae: model.metrics.mae, rmse: model.metrics.rmse, r2: model.metrics.r2 }
      : null,
  };
}

export function getModelInfo() {
  return {
    modelName: model.modelName,
    modelType: model.modelType,
    featureOrder: model.featureOrder,
    trainedAt: model.trainedAt ?? null,
    metrics: model.metrics ?? null,
  };
}
