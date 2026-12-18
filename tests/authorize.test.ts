import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Request, Response } from 'express';
import { authorize } from '../src/middlewares/authorize.js';
import type { StaffRole } from '../src/types/auth.types.js';

function runAuthorization(role?: StaffRole) {
    let statusCode: number | undefined;
    let responseBody: unknown;
    let nextCalled = false;

    const req = {
        user: role
            ? { id: 1, username: 'test-user', role }
            : undefined,
    } as Request;

    const res = {
        status(code: number) {
            statusCode = code;
            return this;
        },
        json(body: unknown) {
            responseBody = body;
            return this;
        },
    } as unknown as Response;

    authorize('admin')(
        req,
        res,
        () => {
            nextCalled = true;
        }
    );

    return { statusCode, responseBody, nextCalled };
}

test('allows admins through admin-only authorization', () => {
    assert.deepEqual(runAuthorization('admin'), {
        statusCode: undefined,
        responseBody: undefined,
        nextCalled: true,
    });
});

test('rejects cashiers from admin-only authorization', () => {
    assert.deepEqual(runAuthorization('cashier'), {
        statusCode: 403,
        responseBody: { message: 'Access denied' },
        nextCalled: false,
    });
});

test('rejects requests without an authenticated user', () => {
    assert.deepEqual(runAuthorization(), {
        statusCode: 401,
        responseBody: { message: 'Authentication required' },
        nextCalled: false,
    });
});
