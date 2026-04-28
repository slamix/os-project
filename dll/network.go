package main

import "net"

func listNetworkAdaptersJSON() string {
	interfaces, err := net.Interfaces()
	if err != nil {
		return encodeError(err)
	}
	adapters := make([]NetworkAdapterInfo, 0, len(interfaces))
	for _, item := range interfaces {
		addrs, _ := item.Addrs()
		addresses := make([]string, 0, len(addrs))
		for _, addr := range addrs {
			addresses = append(addresses, addr.String())
		}
		adapters = append(adapters, NetworkAdapterInfo{
			Name:         item.Name,
			HardwareAddr: item.HardwareAddr.String(),
			Addresses:    addresses,
			Flags:        item.Flags.String(),
		})
	}
	return encodeOK(adapters)
}
