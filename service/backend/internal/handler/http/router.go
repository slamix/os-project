package http

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"windows-system-backend/internal/config"
	"windows-system-backend/internal/domain/entity"
	appservice "windows-system-backend/internal/service"
)

func NewRouter(cfg config.Config, system *appservice.SystemService) *gin.Engine {
	router := gin.Default()
	router.Use(cors(cfg), apiKey(cfg))

	api := router.Group("/api")
	api.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})
	api.GET("/files", func(c *gin.Context) {
		files, err := system.ListFiles(c.Request.Context(), c.DefaultQuery("path", `C:\`))
		write(c, files, err)
	})
	api.GET("/files/content", func(c *gin.Context) {
		content, err := system.ReadFileContent(c.Request.Context(), c.Query("path"))
		write(c, content, err)
	})
	api.GET("/files/raw", func(c *gin.Context) {
		path := c.Query("path")
		if path == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "path is required"})
			return
		}
		c.File(path)
	})
	api.POST("/files/directories", func(c *gin.Context) {
		var input pathRequest
		if !bind(c, &input) {
			return
		}
		write(c, gin.H{"path": input.Path}, system.CreateDirectory(c.Request.Context(), input.Path))
	})
	api.DELETE("/files", func(c *gin.Context) {
		var input pathRequest
		if !bind(c, &input) {
			return
		}
		write(c, gin.H{"path": input.Path}, system.DeletePath(c.Request.Context(), input.Path))
	})
	api.GET("/disks", func(c *gin.Context) {
		disks, err := system.GetDisks(c.Request.Context())
		write(c, disks, err)
	})
	api.GET("/processes", func(c *gin.Context) {
		processes, err := system.ListProcesses(c.Request.Context())
		write(c, processes, err)
	})
	api.POST("/processes", func(c *gin.Context) {
		var input processStartRequest
		if !bind(c, &input) {
			return
		}
		process, err := system.StartProcess(c.Request.Context(), input.Command)
		write(c, process, err)
	})
	api.DELETE("/processes/:pid", func(c *gin.Context) {
		pid, ok := parseUint32(c, "pid")
		if !ok {
			return
		}
		write(c, gin.H{"pid": pid}, system.KillProcess(c.Request.Context(), pid))
	})
	api.GET("/processes/:pid/threads", func(c *gin.Context) {
		pid, ok := parseUint32(c, "pid")
		if !ok {
			return
		}
		threads, err := system.ListThreads(c.Request.Context(), pid)
		write(c, threads, err)
	})
	api.GET("/settings", func(c *gin.Context) {
		settings, err := system.GetAppSettings(c.Request.Context())
		write(c, settings, err)
	})
	api.PUT("/settings", func(c *gin.Context) {
		var input entity.AppSettings
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		settings, err := system.SaveAppSettings(c.Request.Context(), input)
		write(c, settings, err)
	})
	api.GET("/registry", func(c *gin.Context) {
		root := c.DefaultQuery("root", "HKCU")
		path := c.DefaultQuery("path", "")
		info, err := system.ListRegistryKey(c.Request.Context(), root, path)
		write(c, info, err)
	})
	api.GET("/windows", func(c *gin.Context) {
		windows, err := system.ListWindows(c.Request.Context())
		write(c, windows, err)
	})
	api.GET("/apps/launchable", func(c *gin.Context) {
		apps, err := system.ListLaunchableApps(c.Request.Context())
		write(c, apps, err)
	})
	api.POST("/windows/:hwnd/show", func(c *gin.Context) {
		hwnd, ok := parseHWND(c)
		if !ok {
			return
		}
		write(c, gin.H{"hwnd": hwnd, "visible": true}, system.ShowWindow(c.Request.Context(), hwnd))
	})
	api.POST("/windows/:hwnd/hide", func(c *gin.Context) {
		hwnd, ok := parseHWND(c)
		if !ok {
			return
		}
		write(c, gin.H{"hwnd": hwnd, "visible": false}, system.HideWindow(c.Request.Context(), hwnd))
	})
	api.POST("/windows/:hwnd/close", func(c *gin.Context) {
		hwnd, ok := parseHWND(c)
		if !ok {
			return
		}
		write(c, gin.H{"hwnd": hwnd, "closed": true}, system.CloseWindow(c.Request.Context(), hwnd))
	})
	api.GET("/network/adapters", func(c *gin.Context) {
		adapters, err := system.ListNetworkAdapters(c.Request.Context())
		write(c, adapters, err)
	})
	api.POST("/network/ping", func(c *gin.Context) {
		var input networkHostRequest
		if !bind(c, &input) {
			return
		}
		result, err := system.PingHost(c.Request.Context(), input.Host)
		write(c, result, err)
	})
	api.POST("/network/dns", func(c *gin.Context) {
		var input networkHostRequest
		if !bind(c, &input) {
			return
		}
		result, err := system.LookupDNS(c.Request.Context(), input.Host)
		write(c, result, err)
	})
	api.POST("/network/tcp", func(c *gin.Context) {
		var input networkTCPRequest
		if !bind(c, &input) {
			return
		}
		result, err := system.CheckTCP(c.Request.Context(), input.Host, input.Port)
		write(c, result, err)
	})
	api.POST("/shell/execute", func(c *gin.Context) {
		var input shellExecuteRequest
		if !bind(c, &input) {
			return
		}
		write(c, gin.H{"target": input.Target}, system.ShellExecute(c.Request.Context(), input.Target))
	})
	api.POST("/hooks/keyboard/start", func(c *gin.Context) {
		write(c, gin.H{"running": true}, system.StartKeyboardHook(c.Request.Context()))
	})
	api.POST("/hooks/keyboard/stop", func(c *gin.Context) {
		write(c, gin.H{"running": false}, system.StopKeyboardHook(c.Request.Context()))
	})
	api.GET("/hooks/events", func(c *gin.Context) {
		events, err := system.ListHookEvents(c.Request.Context())
		write(c, events, err)
	})

	return router
}

type pathRequest struct {
	Path string `json:"path"`
}

type processStartRequest struct {
	Command string `json:"command"`
}

type shellExecuteRequest struct {
	Target string `json:"target"`
}

type networkHostRequest struct {
	Host string `json:"host"`
}

type networkTCPRequest struct {
	Host string `json:"host"`
	Port uint16 `json:"port"`
}

func bind(c *gin.Context, input any) bool {
	if err := c.ShouldBindJSON(input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return false
	}
	return true
}

func write(c *gin.Context, data any, err error) {
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}

func parseHWND(c *gin.Context) (uintptr, bool) {
	value, err := strconv.ParseUint(c.Param("hwnd"), 10, 64)
	if err != nil || value == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid hwnd"})
		return 0, false
	}
	return uintptr(value), true
}

func parseUint32(c *gin.Context, name string) (uint32, bool) {
	value, err := strconv.ParseUint(c.Param(name), 10, 32)
	if err != nil || value == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid " + name})
		return 0, false
	}
	return uint32(value), true
}

func apiKey(cfg config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		if cfg.APIKey != "" && c.GetHeader("X-API-Key") != cfg.APIKey {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid api key"})
			return
		}
		c.Next()
	}
}

func cors(cfg config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", cfg.CORSOrigin)
		c.Header("Access-Control-Allow-Headers", "Content-Type, X-API-Key")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
