package repository

import "testing"

func TestSplitKey(t *testing.T) {
	parts := SplitKey("ts:SEARCH:SUCCESS")
	if len(parts) != 3 || parts[1] != "SEARCH" || parts[2] != "SUCCESS" {
		t.Fatalf("unexpected split: %#v", parts)
	}
}

func TestToFloat(t *testing.T) {
	v, ok := toFloat(float64(3))
	if !ok || v != 3 {
		t.Fatalf("expected 3, got %v ok=%v", v, ok)
	}
}
