import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    private redisClient: Redis;

    onModuleInit() {
        this.redisClient = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        db: parseInt(process.env.REDIS_DB || '0', 10),
    });

        this.redisClient.on('connect', () => {
        console.log('✅ Redis conectado');
        });

        this.redisClient.on('error', (err) => {
        console.error('❌ Error Redis:', err);
        });
    }

    async onModuleDestroy() {
        await this.redisClient.quit();
    }

    async get<T>(key: string): Promise<T | null> {
        const data = await this.redisClient.get(key);
        return data ? (JSON.parse(data) as T) : null;
    }

    async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
        await this.redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    }

    async del(key: string): Promise<void> {
        await this.redisClient.del(key);
    }
}
