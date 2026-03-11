//go:build !windows

package main

func getDisksJSON() string {
	return encodeOK([]DiskInfo{
		{Name: "/", Type: "fixed", TotalBytes: 512 * 1024 * 1024 * 1024, FreeBytes: 128 * 1024 * 1024 * 1024, UsedBytes: 384 * 1024 * 1024 * 1024},
	})
}
