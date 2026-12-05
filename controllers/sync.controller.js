const db = require("../models/index");
const HttpError = require("../utils/httpError");
const editors = require("../utils/editors");
const { visibleWhere, checkEdit } = require("../utils/access");

const { PendingVersion } = db;

const VERSION_NOT_FOUND = "Версия не найдена";

function makeSync({ Model, resource, notFound, owned }) {
  function scope(user) {
    return owned ? visibleWhere(user) : {};
  }

  function mayEdit(user, record) {
    if (owned) {
      checkEdit(user, record);
    }
  }

  async function findRecord(user, id) {
    const record = await Model.findOne({ where: { id, ...scope(user) } });
    if (!record) {
      throw new HttpError(404, notFound);
    }
    return record;
  }

  function status(record, user) {
    return {
      version: record.version,
      editors: editors.others(resource, record.id, user.id),
    };
  }

  async function getEditors(req, res) {
    const record = await findRecord(req.user, req.recordId);
    res.status(200).json(status(record, req.user));
  }

  async function startEditing(req, res) {
    const record = await findRecord(req.user, req.recordId);
    mayEdit(req.user, record);
    editors.touch(resource, record.id, req.user.id);
    res.status(200).json(status(record, req.user));
  }

  async function stopEditing(req, res) {
    editors.release(resource, req.recordId, req.user.id);
    res.status(204).end();
  }

  async function listAll(req, res) {
    const versions = await PendingVersion.findAll({
      where: { resource },
      order: [["id", "ASC"]],
    });
    if (versions.length === 0) {
      return res.status(200).json([]);
    }
    const visible = await Model.findAll({
      where: { id: versions.map((v) => v.recordId), ...scope(req.user) },
      attributes: ["id"],
    });
    const ids = new Set(visible.map((record) => record.id));
    res.status(200).json(versions.filter((v) => ids.has(v.recordId)));
  }

  async function listForRecord(req, res) {
    const record = await findRecord(req.user, req.recordId);
    const versions = await PendingVersion.findAll({
      where: { resource, recordId: record.id },
      order: [["id", "ASC"]],
    });
    res.status(200).json(versions);
  }

  async function createVersion(req, res) {
    const record = await findRecord(req.user, req.recordId);
    mayEdit(req.user, record);
    const { version, ...data } = req.body;
    const created = await PendingVersion.create({
      resource,
      recordId: record.id,
      authorId: req.user.id,
      baseVersion: version,
      data,
    });
    res.status(201).json(created);
  }

  async function removeVersion(req, res) {
    const record = await findRecord(req.user, req.recordId);
    const pending = await PendingVersion.findOne({
      where: { id: req.versionId, resource, recordId: record.id },
    });
    if (!pending) {
      throw new HttpError(404, VERSION_NOT_FOUND);
    }
    if (pending.authorId !== req.user.id) {
      mayEdit(req.user, record);
    }
    await pending.destroy();
    res.status(204).end();
  }

  return {
    getEditors,
    startEditing,
    stopEditing,
    listAll,
    listForRecord,
    createVersion,
    removeVersion,
  };
}

module.exports = makeSync;
