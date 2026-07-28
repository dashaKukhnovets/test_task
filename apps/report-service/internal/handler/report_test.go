package handler

import "testing"

func TestParseRangeRequiresValues(t *testing.T) {
	_, _, err := parseRange("", "")
	if err == nil {
		t.Fatal("expected error for empty range")
	}
}

func TestParseRangeValid(t *testing.T) {
	from, to, err := parseRange("2026-01-01T00:00:00Z", "2026-01-08T00:00:00Z")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !to.After(from) {
		t.Fatalf("expected to > from, got from=%v to=%v", from, to)
	}
}
