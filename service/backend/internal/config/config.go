package config

import (
	"bufio"
	"os"
	"strings"
)

type Config struct {
	Port            string
	APIKey          string
	CORSOrigin      string
	UseMockProvider bool
	DLLPath         string
}

func Load() Config {
	loadDotEnv(".env")
	loadDotEnv("service/backend/.env")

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

func loadDotEnv(path string) {
	file, err := os.Open(path)
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		key, value, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key = strings.TrimSpace(key)
		value = strings.Trim(strings.TrimSpace(value), `"'`)
		if key == "" || os.Getenv(key) != "" {
			continue
		}
		_ = os.Setenv(key, value)
	}
}
