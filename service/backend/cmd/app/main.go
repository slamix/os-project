package main

import (
	"log"

	"windows-system-backend/internal/config"
	httpHandler "windows-system-backend/internal/handler/http"
	dllrepo "windows-system-backend/internal/repository/dll"
	mockrepo "windows-system-backend/internal/repository/mock"
	appservice "windows-system-backend/internal/service"
)

func main() {
	cfg := config.Load()

	var provider appservice.SystemProvider
	if cfg.UseMockProvider {
		provider = mockrepo.NewProvider()
	} else {
		provider = dllrepo.NewProvider(cfg.DLLPath)
	}

	systemService := appservice.NewSystemService(provider)
	router := httpHandler.NewRouter(cfg, systemService)

	log.Printf("backend listening on :%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatal(err)
	}
}
