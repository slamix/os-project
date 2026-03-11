//go:build windows

package main

import (
	"syscall"
	"unsafe"
)

var (
	kernel32                  = syscall.NewLazyDLL("kernel32.dll")
	procGetLogicalDriveString = kernel32.NewProc("GetLogicalDriveStringsW")
	procGetDiskFreeSpaceEx    = kernel32.NewProc("GetDiskFreeSpaceExW")
	procGetDriveType          = kernel32.NewProc("GetDriveTypeW")
)

func getDisksJSON() string {
	buffer := make([]uint16, 254)
	length, _, err := procGetLogicalDriveString.Call(uintptr(len(buffer)), uintptr(unsafe.Pointer(&buffer[0])))
	if length == 0 {
		return encodeError(err)
	}

	disks := make([]DiskInfo, 0)
	start := 0
	for i := 0; i < int(length); i++ {
		if buffer[i] != 0 {
			continue
		}
		if i > start {
			name := syscall.UTF16ToString(buffer[start:i])
			disks = append(disks, diskInfo(name))
		}
		start = i + 1
	}
	return encodeOK(disks)
}

func diskInfo(name string) DiskInfo {
	drive, _ := syscall.UTF16PtrFromString(name)
	var freeBytesAvailable, totalBytes, totalFreeBytes uint64
	procGetDiskFreeSpaceEx.Call(
		uintptr(unsafe.Pointer(drive)),
		uintptr(unsafe.Pointer(&freeBytesAvailable)),
		uintptr(unsafe.Pointer(&totalBytes)),
		uintptr(unsafe.Pointer(&totalFreeBytes)),
	)
	driveType, _, _ := procGetDriveType.Call(uintptr(unsafe.Pointer(drive)))
	return DiskInfo{
		Name:       name,
		Type:       driveTypeName(uint32(driveType)),
		TotalBytes: totalBytes,
		FreeBytes:  totalFreeBytes,
		UsedBytes:  totalBytes - totalFreeBytes,
	}
}

func driveTypeName(value uint32) string {
	switch value {
	case 2:
		return "removable"
	case 3:
		return "fixed"
	case 4:
		return "remote"
	case 5:
		return "cdrom"
	case 6:
		return "ramdisk"
	default:
		return "unknown"
	}
}
