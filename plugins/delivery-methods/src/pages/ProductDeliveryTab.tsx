import { useEffect, useState } from "react";
import { getSDK } from "../../../sdk";
import { toDeliveryMethod, toProductDeliveryConfig } from "../domain";
import type { DeliveryMethod } from "../domain";

export function ProductDeliveryTab() {
  const sdk = getSDK();
  const productId = sdk.thisPlugin.productId ?? "";

  const [methods, setMethods] = useState<DeliveryMethod[]>([]);
  const [disabledIds, setDisabledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      return;
    }

    async function load() {
      try {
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

        const [objects, data] = await Promise.all([
          sdk.thisPlugin.objects.list("method"),
          sdk.thisPlugin.getData(productId) as Promise<Record<string, unknown> | null>,
        ]);

        const mapped = objects
          .map((obj) => {
            try {
              return toDeliveryMethod(obj);
            } catch {
              return null;
            }
          })
          .filter((m): m is DeliveryMethod => m !== null);
        setMethods(mapped);

        const config = toProductDeliveryConfig(data);
        setDisabledIds(new Set(config.disabledMethodIds));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load delivery methods.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [productId, sdk]);

  function toggleMethod(methodId: string) {
    setDisabledIds((prev) => {
      const next = new Set(prev);
      if (next.has(methodId)) {
        next.delete(methodId);
      } else {
        next.add(methodId);
      }
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await sdk.thisPlugin.setData(productId, { disabledMethodIds: Array.from(disabledIds) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save delivery settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="tc-plugin" style={{ padding: "1rem" }}>Loading...</div>;

  if (!productId) {
    return (
      <div className="tc-plugin" style={{ padding: "1rem" }}>
        <p className="tc-error">This tab must be opened from a product detail page.</p>
      </div>
    );
  }

  const activeMethods = methods.filter((m) => m.active);

  return (
    <div className="tc-plugin" style={{ padding: "1.5rem" }}>
      <h3 style={{ margin: "0 0 1rem" }}>Delivery Methods</h3>
      {error && <p className="tc-error">{error}</p>}

      {activeMethods.length === 0 ? (
        <p>No delivery methods have been configured yet. Add one from the Delivery Methods admin page.</p>
      ) : (
        <>
          <table className="tc-table" style={{ marginBottom: "1rem" }}>
            <thead>
              <tr>
                <th>Method</th>
                <th align="right">Enabled for this product</th>
              </tr>
            </thead>
            <tbody>
              {activeMethods.map((method) => {
                const enabled = !disabledIds.has(method.objectId);
                return (
                  <tr key={method.objectId}>
                    <td>
                      {method.name}
                      {method.description && (
                        <div style={{ fontSize: "12px", color: "#64748b" }}>{method.description}</div>
                      )}
                    </td>
                    <td align="right">
                      {canEdit ? (
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={() => toggleMethod(method.objectId)}
                        />
                      ) : (
                        <span className={`tc-badge ${enabled ? "tc-badge--success" : "tc-badge--danger"}`}>
                          {enabled ? "Enabled" : "Disabled"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {canEdit && (
            <button className="tc-primary-button" onClick={() => void handleSave()} disabled={saving}>
              {saved ? "Saved!" : saving ? "Saving..." : "Save"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
