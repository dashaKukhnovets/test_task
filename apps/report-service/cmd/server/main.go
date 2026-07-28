package main

import (
	"log"
	"net"
	"os"

	"github.com/go-redis/redis/v8"
	"google.golang.org/grpc"

	"github.com/screening-platform/report-service/internal/handler"
	"github.com/screening-platform/report-service/internal/repository"
	"github.com/screening-platform/report-service/internal/service"
	pb "github.com/screening-platform/report-service/proto"
)

func main() {
	redisURL := getenv("REDIS_URL", "redis://localhost:6379")
	opts, err := redis.ParseURL(redisURL)
	if err != nil {
		log.Fatalf("redis parse: %v", err)
	}
	rdb := redis.NewClient(opts)

	metrics := repository.NewRedisMetrics(rdb)
	reports := service.NewReportService(metrics)
	reportHandler := handler.NewReportHandler(reports)

	port := getenv("GRPC_PORT", "50051")
	lis, err := net.Listen("tcp", ":"+port)
	if err != nil {
		log.Fatalf("listen: %v", err)
	}

	s := grpc.NewServer()
	pb.RegisterReportServiceServer(s, reportHandler)
	log.Printf("report-service listening on :%s", port)
	if err := s.Serve(lis); err != nil {
		log.Fatalf("serve: %v", err)
	}
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
