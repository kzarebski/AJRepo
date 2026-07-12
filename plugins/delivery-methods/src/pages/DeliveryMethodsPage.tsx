import { useCallback, useEffect, useState } from "react";
import { getSDK } from "../../../sdk";
import { toDeliveryMethod } from "../domain";
import type { DeliveryMethod } from "../domain";

export function DeliveryMethodsPage() {
  const [methods, setMethods] = useState<DeliveryMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(false);

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);

  const loadMethods = useCallback(async () => {
    try {
      const sdk = getSDK();
      const objects = await sdk.thisPlugin.objects.list("method");
      const mapped = objects
        .map((obj) => {
          try {
            return toDeliveryMethod(obj);
          } catch {
            // A single malformed object (e.g. written via a direct API call
            // bypassing this plugin's validation) must not crash the whole list.
            return null;
          }
        })
        .filter((m): m is DeliveryMethod => m !== null);
      setMethods(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load delivery methods.");
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const sdk = getSDK();
        const token = await sdk.hostApp.getToken();
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            const permissions = (payload.permissions ?? []) as string[];
            setCanEdit(permissions.includes("EDIT"));
          } catch {
            /* invalid token — leave canEdit false */
          }
        }
      } finally {
        await loadMethods();
        setLoading(false);
      }
    }
    void init();
  }, [loadMethods]);

  async function handleAdd() {
    if (!newName.trim()) {
      setError("Name is required.");
      return;
    }
    setError(null);
    setAdding(true);
    try {
      const sdk = getSDK();
      const id = crypto.randomUUID();
      await sdk.thisPlugin.objects.save("method", id, {
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        active: true,
      });
      setNewName("");
      setNewDescription("");
      await loadMethods();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add delivery method.");
    } finally {
      setAdding(false);
    }
  }

  function startEdit(method: DeliveryMethod) {
    setEditingId(method.objectId);
    setEditName(method.name);
    setEditDescription(method.description ?? "");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditDescription("");
  }

  async function handleSaveEdit(method: DeliveryMethod) {
    if (!editName.trim()) {
      setError("Name is required.");
      return;
    }
    setError(null);
    setBusyId(method.objectId);
    try {
      const sdk = getSDK();
      // Full replace — must always resend the current `active` value, otherwise
      // an edit would silently reset a deactivated method back to active.
      await sdk.thisPlugin.objects.save("method", method.objectId, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
        active: method.active,
      });
      cancelEdit();
      await loadMethods();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save delivery method.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(method: DeliveryMethod) {
    setError(null);
    setBusyId(method.objectId);
    try {
      const sdk = getSDK();
      await sdk.thisPlugin.objects.save("method", method.objectId, {
        name: method.name,
        description: method.description,
        active: !method.active,
      });
      await loadMethods();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update delivery method.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <div className="tc-plugin" style={{ padding: "1rem" }}>Loading...</div>;

  return (
    <div className="tc-plugin" style={{ padding: "1.5rem", maxWidth: 800 }}>
      <h1>Delivery Methods</h1>
      {error && <p className="tc-error">{error}</p>}

      {canEdit && (
        <div className="tc-flex" style={{ marginBottom: "1rem" }}>
          <input
            className="tc-input"
            placeholder="Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            className="tc-input"
            placeholder="Description (optional)"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />
          <button className="tc-primary-button" onClick={() => void handleAdd()} disabled={adding}>
            {adding ? "Adding..." : "Add"}
          </button>
        </div>
      )}

      {methods.length === 0 ? (
        <p>No delivery methods yet. {canEdit ? "Add one above." : ""}</p>
      ) : (
        <table className="tc-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Status</th>
              {canEdit && <th></th>}
            </tr>
          </thead>
          <tbody>
            {methods.map((method) => {
              const isEditing = editingId === method.objectId;
              const isBusy = busyId === method.objectId;
              return (
                <tr key={method.objectId} style={method.active ? undefined : { opacity: 0.55 }}>
                  {isEditing ? (
                    <>
                      <td>
                        <input className="tc-input" value={editName} onChange={(e) => setEditName(e.target.value)} />
                      </td>
                      <td>
                        <input
                          className="tc-input"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                        />
                      </td>
                      <td>
                        <span className={`tc-badge ${method.active ? "tc-badge--success" : "tc-badge--danger"}`}>
                          {method.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="tc-flex">
                          <button
                            className="tc-primary-button"
                            onClick={() => void handleSaveEdit(method)}
                            disabled={isBusy}
                          >
                            Save
                          </button>
                          <button className="tc-ghost-button" onClick={cancelEdit} disabled={isBusy}>
                            Cancel
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{method.name}</td>
                      <td>{method.description ?? ""}</td>
                      <td>
                        <span className={`tc-badge ${method.active ? "tc-badge--success" : "tc-badge--danger"}`}>
                          {method.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      {canEdit && (
                        <td>
                          <div className="tc-flex">
                            <button className="tc-ghost-button" onClick={() => startEdit(method)} disabled={isBusy}>
                              Edit
                            </button>
                            {method.active ? (
                              <button
                                className="tc-ghost-button tc-ghost-button--danger"
                                onClick={() => void handleToggleActive(method)}
                                disabled={isBusy}
                              >
                                Deactivate
                              </button>
                            ) : (
                              <button
                                className="tc-ghost-button"
                                onClick={() => void handleToggleActive(method)}
                                disabled={isBusy}
                              >
                                Reactivate
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
