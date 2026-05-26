declare global {
  const __VERSION__: string;
  const __DEV__: boolean;

  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: "development" | "production" | "test";
    }
  }
}

export {};
