let runtimeEnv = {};

export function setRuntimeEnv(env = {}) {
  runtimeEnv = {
    ...runtimeEnv,
    ...env
  };
}

export function getRuntimeEnv() {
  return {
    ...(typeof process !== "undefined" && process.env ? process.env : {}),
    ...runtimeEnv
  };
}

export function getEnvValue(key) {
  return getRuntimeEnv()[key];
}
