export interface AppConfig {
  port: number;
  lmstudio: {
    baseUrl: string;
    /** Optional explicit model id; when empty the first model from /v1/models is used. */
    model: string;
  };
}

export default (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  lmstudio: {
    baseUrl: process.env.LMSTUDIO_BASE_URL ?? 'http://localhost:1234/v1',
    model: process.env.LMSTUDIO_MODEL ?? '',
  },
});
