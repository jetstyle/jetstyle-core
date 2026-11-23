import { z } from '@hono/zod-openapi'
import { pgTable, serial, varchar, timestamp, text, jsonb, integer } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'

// JSONB helpers
const apiKeyTenantsZod = z.object({ list: z.array(z.string()) }).nullable().optional()

// *********************************************
export const TableUsers = pgTable('users', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 256 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),

  tenant: varchar('tenant', { length: 256 }).notNull(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  username: varchar('username', { length: 256 }),
  password: varchar('password', { length: 256 }),
  email: varchar('email', { length: 256 }),
  emailVerifiedAt: timestamp('email_verified_at').defaultNow(),
  phone: varchar('phone', { length: 256 }),
  locale: varchar('locale', { length: 256 }),
  geoRegion: varchar('geo_region', { length: 256 }),

  termsAcceptedAt: timestamp('terms_accepted_at'),
  termsAcceptedVersion: varchar('terms_accepted_version', { length: 64 }),
  privacyAcceptedAt: timestamp('privacy_accepted_at'),
  privacyAcceptedVersion: varchar('privacy_accepted_version', { length: 64 }),
  marketingOptedInAt: timestamp('marketing_opted_in_at'),
  marketingOptedOutAt: timestamp('marketing_opted_out_at'),

  avatarFileId: varchar('avatar_file_id', { length: 256 }),
  avatarUrl: text('avatar_url'),

  scopes: jsonb('scopes').$type<Array<string>>().default([])
})

export const UserInsertSchema = createInsertSchema(TableUsers)
  .omit({
    id: true,
    uuid: true,
    createdAt: true,
    updatedAt: true,
    emailVerifiedAt: true,
    scopes: true,
    termsAcceptedAt: true,
    termsAcceptedVersion: true,
    privacyAcceptedAt: true,
    privacyAcceptedVersion: true,
    marketingOptedInAt: true,
    marketingOptedOutAt: true,
  })
  .extend({
    scopes: z.array(z.string()).nullable().optional()
  })

export type NewUser = typeof TableUsers.$inferInsert
export type User = typeof TableUsers.$inferSelect
export type NewUserRequest = z.infer<typeof UserInsertSchema>

export const UserSelectSchema = createSelectSchema(TableUsers)
  .omit({
    scopes: true
  })
  .extend({
    scopes: z.array(z.string()).nullable().optional()
  })

export const UserPatchSchema = UserInsertSchema.partial()

// ****************************************************************************

export const TableTenants = pgTable('tenants', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 256 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),

  name: varchar('name', { length: 256 }).notNull(),
  displayName: varchar('display_name', { length: 256 }).notNull(),
  ownerUserId: varchar('owner_user_id', { length: 256 }),

  tenantType: varchar('tenant_type', {
    length: 256,
    enum: ['tenant-management', 'customer-tenant']
  }).notNull(),

  logoAssetId: varchar('logo_asset_id', { length: 256 }),
  logoUrl: varchar('logo_url', { length: 512 }),

  parentTenantName: varchar('parent_tenant_name', { length: 256 }),

  allowedRegistrationDomains: text('allowed_registration_domains')
})

export const TenantInsertSchema = createInsertSchema(TableTenants)
  .omit({
    id: true,
    uuid: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    allowedRegistrationDomains: z.string().nullable().optional()
  })

export const TenantPatchSchema = TenantInsertSchema.partial()
export type NewTenant = typeof TableTenants.$inferInsert
export type Tenant = typeof TableTenants.$inferSelect
export type NewTenantRequest = z.infer<typeof TenantInsertSchema>

export const TenantSelectSchema = createSelectSchema(TableTenants)
  .extend({
    allowedRegistrationDomains: z.string().nullable().optional()
  })

// ****************************************************************************

export const TableBasicAuthAccounts = pgTable('basic_auth_accounts', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 256 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),

  login: varchar('login', { length: 256 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 256 }).notNull(),

  tenant: varchar('tenant', { length: 256 }),
  lastLoginAt: timestamp('last_login_at'),
  loginAttempts: integer('login_attempts').notNull().default(0),
  status: varchar('status', {
    length: 64,
    enum: ['active', 'inactive']
  }).notNull().default('active'),

  roles: jsonb('roles').$type<Array<string>>().default([]),
})

export const BasicAuthAccountInsertSchema = createInsertSchema(TableBasicAuthAccounts)
  .omit({
    id: true,
    uuid: true,
    createdAt: true,
    updatedAt: true,
    lastLoginAt: true,
    loginAttempts: true,
    roles: true,
    passwordHash: true
  })
  .extend({
    roles: z.array(z.string()).nullable().optional(),
    password: z.string().min(8)
  })

export const BasicAuthAccountUpdateSchema = BasicAuthAccountInsertSchema.partial()

export type NewBasicAuthAccount = typeof TableBasicAuthAccounts.$inferInsert
export type BasicAuthAccount = typeof TableBasicAuthAccounts.$inferSelect
export type NewBasicAuthAccountRequest = z.infer<typeof BasicAuthAccountInsertSchema>

export const BasicAuthAccountSelectSchema = createSelectSchema(TableBasicAuthAccounts)
  .omit({
    passwordHash: true
  })
  .extend({
    roles: z.array(z.string()).nullable().optional()
  })

// ****************************************************************************
// API Keys

export const TableApiKeys = pgTable('api_keys', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 256 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),

  userId: varchar('user_id', { length: 256 }).notNull(),
  label: varchar('label', { length: 256 }),

  // Storage model: key visible to user is "<prefix>.<secret>"
  // We store only prefix and bcrypt hash(secret)
  prefix: varchar('prefix', { length: 64 }).notNull().unique(),
  secretHash: varchar('secret_hash', { length: 256 }).notNull(),

  status: varchar('status', { length: 64, enum: ['active', 'inactive'] }).notNull().default('active'),

  scopes: jsonb('scopes').$type<Array<string>>().default([]),
  tenants: jsonb('tenants').$type<{ list: Array<string> } | null>().default(null),

  lastUsedAt: timestamp('last_used_at'),
})

export const ApiKeyInsertSchema = createInsertSchema(TableApiKeys)
  .omit({
    id: true,
    uuid: true,
    createdAt: true,
    updatedAt: true,
    scopes: true,
    tenants: true,
    lastUsedAt: true,
    prefix: true,
    secretHash: true,
  })
  .extend({
    scopes: z.array(z.string()).nullable().optional(),
    tenants: apiKeyTenantsZod,
  })

export type NewApiKey = typeof TableApiKeys.$inferInsert
export type ApiKey = typeof TableApiKeys.$inferSelect
export type NewApiKeyRequest = z.infer<typeof ApiKeyInsertSchema>

export const ApiKeySelectSchema = createSelectSchema(TableApiKeys)
  .omit({
    secretHash: true,
    scopes: true,
    tenants: true,
  })
  .extend({
    scopes: z.array(z.string()).nullable().optional(),
    tenants: apiKeyTenantsZod,
  })

export const ApiKeyPatchSchema = ApiKeyInsertSchema.partial()
