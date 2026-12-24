import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " is required for isolated product snapshot acceptance.");
  return value.replace(/^"(.*)"$/s, "$1");
}

function assertLocalEndpoint(raw, label, expectedPort = null) {
  const url = new URL(raw);
  if (!["127.0.0.1", "localhost"].includes(url.hostname) ||
      (expectedPort !== null && url.port !== expectedPort) ||
      (expectedPort === null && (!/^\d+$/.test(url.port) || Number(url.port) < 1 || Number(url.port) > 65535))) {
    throw new Error(label + " refuses non-loopback or invalid local endpoints.");
  }
  return url;
}

function docker(args, input = undefined) {
  const result = spawnSync("docker", args, {
    input,
    encoding: "utf8",
    timeout: 120_000,
    maxBuffer: 12 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error("Docker command failed (" + result.status + "): " +
      String(result.stderr || result.stdout || "no output").slice(-12_000));
  }
  return String(result.stdout ?? "");
}

function psql(container, database, sql) {
  return docker([
    "exec", "-i", container,
    "psql", "-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", database,
  ], sql);
}

function writeSqlFile(container, path, sql) {
  const result = spawnSync("docker", ["exec", "-i", container, "sh", "-c", "cat > " + path], {
    input: sql,
    encoding: "utf8",
    timeout: 120_000,
    maxBuffer: 12 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    throw new Error("Disposable SQL file upload failed: " +
      String(result.error?.message ?? result.stderr ?? result.stdout ?? "unknown Docker error").slice(-12_000));
  }
}

function psqlFile(container, database, path) {
  return docker([
    "exec", container,
    "psql", "-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", database, "-f", path,
  ]);
}

async function main() {
  assertLocalEndpoint(requiredEnv("SUPABASE_URL"), "Local Supabase API", "54321");
  assertLocalEndpoint(requiredEnv("TEST_DATABASE_URL"), "Local PostgreSQL connection");

  const containers = docker(["ps", "--format", "{{.Names}}"])
    .split(/\r?\n/)
    .map(value => value.trim())
    .filter(value => value.startsWith("supabase_db_p2-local-e2e"));
  assert.equal(containers.length, 1,
    "exactly one disposable local Supabase PostgreSQL 17 container must be running");
  const container = containers[0];

  const version = Number(psql(container, "postgres", "SHOW server_version_num;").trim());
  assert.ok(version >= 170000 && version < 180000,
    "snapshot acceptance must execute on PostgreSQL 17, got " + version);

  const database = "p2_import_apply_" + randomUUID().replaceAll("-", "").slice(0, 16);
  const sqlFile = "/tmp/" + database + ".sql";
  let created = false;
  let sqlFileCreated = false;
  try {
    psql(container, "postgres", "CREATE DATABASE " + database + " WITH TEMPLATE template0 ENCODING 'UTF8';");
    created = true;

    const [acceptance, sourceMigration, guardMigration, upsertMigration, supplierMigration] = await Promise.all([
      readFile("supabase/tests/admin_import_snapshot_kind_acceptance.sql", "utf8"),
      readFile("supabase/migrations/20261111230620_enforce_admin_import_snapshot_kind.sql", "utf8"),
      readFile("supabase/migrations/20261204210000_admin_import_snapshot_application_row_replay_guards.sql", "utf8"),
      readFile("supabase/migrations/20261205093000_admin_import_product_snapshot_upsert.sql", "utf8"),
      readFile("supabase/migrations/20261205100000_admin_import_supplier_snapshot_application.sql", "utf8"),
    ]);

    const sourceInclude = "\\ir ../migrations/20261111230620_enforce_admin_import_snapshot_kind.sql";
    const guardInclude = "\\ir ../migrations/20261204210000_admin_import_snapshot_application_row_replay_guards.sql";
    const upsertInclude = "\\ir ../migrations/20261205093000_admin_import_product_snapshot_upsert.sql";
    const supplierInclude = "\\ir ../migrations/20261205100000_admin_import_supplier_snapshot_application.sql";
    const stopDirective = "\\set ON_ERROR_STOP on";
    assert.ok(acceptance.startsWith(stopDirective + "\n"),
      "the snapshot acceptance must begin with the psql error-stop directive");
    for (const include of [sourceInclude, guardInclude, upsertInclude, supplierInclude]) {
      assert.equal(acceptance.split(include).length - 1, 1,
        "the snapshot acceptance must include each canonical migration exactly once: " + include);
    }

    // Replace psql includes using callbacks so dollar-quoted SQL is copied verbatim.
    let runnable = acceptance.slice(stopDirective.length + 1);
    runnable = runnable.replace(sourceInclude, () => sourceMigration);
    runnable = runnable.replace(guardInclude, () => guardMigration);
    runnable = runnable.replace(upsertInclude, () => upsertMigration);
    runnable = runnable.replace(supplierInclude, () => supplierMigration);

    // Run against an isolated disposable database, never the app database.
    writeSqlFile(container, sqlFile, runnable);
    sqlFileCreated = true;
    const output = psqlFile(container, database, sqlFile);
    assert.match(output, /PASS: PostgreSQL 17 snapshot source-kind binding, product price preservation, customer pending state, supplier create\/update and omitted-field preservation, inactive supplier review, duplicate\/reject counters, idempotent replay, tenant isolation, profile reuse and audit/,
      "the isolated PostgreSQL acceptance must print its full product/customer/supplier pass boundary");
    process.stdout.write(output);
    process.stdout.write("PASS isolated PostgreSQL 17 product/customer/supplier snapshot application acceptance; disposable database=" +
      database + "; no application database rows or production systems were changed.\n");
  } finally {
    if (sqlFileCreated) docker(["exec", container, "rm", "-f", sqlFile]);
    if (created) psql(container, "postgres", "DROP DATABASE IF EXISTS " + database + " WITH (FORCE);");
  }
}

main().catch(error => {
  process.stderr.write(String(error?.stack ?? error) + "\n");
  process.exitCode = 1;
});
