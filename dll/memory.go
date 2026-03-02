package main

/*
#include <stdlib.h>
*/
import "C"
import "unsafe"

func cString(value string) *C.char {
	return C.CString(value)
}

//export FreeCString
func FreeCString(value *C.char) {
	if value != nil {
		C.free(unsafe.Pointer(value))
	}
}
