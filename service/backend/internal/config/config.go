package config

import "os"

type Config struct {
	Port            string
	APIKey          string
	CORSOrigin      string
	UseMockProvider bool
	DLLPath         string
}

func Load() Config {
	return Config{
		Port:            env("BACKEND_PORT", "8080"),
		APIKey:          env("API_KEY", "dev-api-key"),
		CORSOrigin:      env("CORS_ORIGIN", "http://localhost:5173"),
		UseMockProvider: env("USE_MOCK_PROVIDER", "true") != "false",
		DLLPath:         env("DLL_PATH", "./system.dll"),
	}
}

func env(key string, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}
