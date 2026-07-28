# Regenerates Go gRPC stubs from the single source of truth: proto/report.proto
# Requires: protoc, protoc-gen-go, protoc-gen-go-grpc

.PHONY: proto
proto:
	protoc \
		--proto_path=proto \
		--go_out=apps/report-service/proto --go_opt=paths=source_relative \
		--go-grpc_out=apps/report-service/proto --go-grpc_opt=paths=source_relative \
		proto/report.proto

.PHONY: test-report-service
test-report-service:
	cd apps/report-service && go test ./...
