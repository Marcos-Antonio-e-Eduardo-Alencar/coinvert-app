// hooks/useDatabase.js
import * as SQLite from "expo-sqlite";

/**
 * Adaptador que normaliza a API do expo-sqlite:
 * - Se existir a API NOVA (assíncrona) openDatabaseAsync (SDK 54+), usamos ela.
 * - Se só existir a API antiga (síncrona) openDatabase, criamos wrappers async.
 *
 * Tabelas:
 *  - favoritos(id, moeda UNIQUE)
 *  - historico(id, origem, destino, valor, resultado, data)
 */

let dbPromise = null;

async function getDB() {
  if (dbPromise) return dbPromise;

  // ------- API NOVA (assíncrona) -------
  if (typeof SQLite.openDatabaseAsync === "function") {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync("conversor.db");
      // opcional: melhora locking em Android
      await db.execAsync?.("PRAGMA journal_mode = WAL;");

      await db.execAsync?.(`
        CREATE TABLE IF NOT EXISTS favoritos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          moeda TEXT UNIQUE NOT NULL
        );
      `);
      await db.execAsync?.(`
        CREATE TABLE IF NOT EXISTS historico (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          origem   TEXT NOT NULL,
          destino  TEXT NOT NULL,
          valor    REAL,
          resultado REAL,
          data     TEXT
        );
      `);

      // adiciona helpers p/ manter interface igual à do wrapper legacy
      return {
        execAsync: (sql) => db.execAsync(sql),
        runAsync:  (sql, params=[]) => db.runAsync(sql, params),
        getAllAsync: async (sql, params=[]) => {
          const res = await db.getAllAsync?.(sql, params);
          // getAllAsync já retorna array no SDK novo
          return res ?? [];
        }
      };
    })();
    return dbPromise;
  }

  // ------- API ANTIGA (síncrona) -------
  if (typeof SQLite.openDatabase === "function") {
    const legacy = SQLite.openDatabase("conversor.db");

    const wrapper = {
      execAsync(sql) {
        return new Promise((resolve, reject) => {
          legacy.transaction(tx => {
            tx.executeSql(sql, [], () => resolve(), (_, err) => { reject(err); return true; });
          });
        });
      },
      runAsync(sql, params = []) {
        return new Promise((resolve, reject) => {
          legacy.transaction(tx => {
            tx.executeSql(sql, params, (_, res) => resolve(res), (_, err) => { reject(err); return true; });
          });
        });
      },
      getAllAsync(sql, params = []) {
        return new Promise((resolve, reject) => {
          legacy.transaction(tx => {
            tx.executeSql(sql, params, (_, { rows }) => resolve(rows._array), (_, err) => { reject(err); return true; });
          });
        });
      },
    };

    dbPromise = (async () => {
      await wrapper.execAsync(`
        CREATE TABLE IF NOT EXISTS favoritos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          moeda TEXT UNIQUE NOT NULL
        );
      `);
      await wrapper.execAsync(`
        CREATE TABLE IF NOT EXISTS historico (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          origem   TEXT NOT NULL,
          destino  TEXT NOT NULL,
          valor    REAL,
          resultado REAL,
          data     TEXT
        );
      `);
      return wrapper;
    })();

    return dbPromise;
  }

  throw new Error("expo-sqlite não está disponível nesta instalação.");
}

// ------- FAVORITOS -------
export async function addFavorito(moeda) {
  const db = await getDB();
  await db.runAsync?.("INSERT OR IGNORE INTO favoritos (moeda) VALUES (?);", [moeda]);
}

export async function removeFavorito(moeda) {
  const db = await getDB();
  await db.runAsync?.("DELETE FROM favoritos WHERE moeda = ?;", [moeda]);
}

export async function listarFavoritos() {
  const db = await getDB();
  const rows = await db.getAllAsync?.("SELECT moeda FROM favoritos ORDER BY moeda ASC;", []);
  // retorna array simples de strings
  return (rows || []).map(r => r.moeda);
}

// ------- HISTÓRICO -------
export async function salvarConversao(origem, destino, valor, resultado) {
  const data = new Date().toLocaleString("pt-BR");
  const db = await getDB();
  await db.runAsync?.(
    "INSERT INTO historico (origem, destino, valor, resultado, data) VALUES (?, ?, ?, ?, ?);",
    [origem, destino, valor, resultado, data]
  );
}

export async function listarHistorico() {
  const db = await getDB();
  const rows = await db.getAllAsync?.("SELECT * FROM historico ORDER BY id DESC;", []);
  return rows || [];
}

export async function limparHistorico() {
  const db = await getDB();
  await db.runAsync?.("DELETE FROM historico;", []);
}

// expõe uma inicialização opcional (usada no primeiro load)
export async function initDB() { await getDB(); }
