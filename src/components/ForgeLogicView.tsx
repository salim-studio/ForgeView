import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { makeUid } from '../data/forgePresets';
import {
  ForgeProject,
  LogicAction,
  LogicRule,
  LogicTrigger,
} from '../types/forge';

interface ForgeLogicViewProps {
  project: ForgeProject;
  onUpdateProject: (patch: Partial<ForgeProject>) => void;
}

const TRIGGER_LABELS: Record<LogicTrigger, string> = {
  on_play_start: 'On Play Start',
  on_key_press: 'On Key Press',
  on_entity_click: 'On Entity Click',
  on_collect: 'On Collectible Pickup',
};

const ACTION_LABELS: Record<LogicAction, string> = {
  toggle_light: 'Toggle Light',
  set_material: 'Assign Material',
  switch_camera: 'Switch Active Camera',
  destroy_entity: 'Hide / Destroy Entity',
  toggle_visibility: 'Toggle Visibility',
  move_entity_up: 'Lift Entity (+1.5m Y)',
  add_score: 'Add Score',
  show_message: 'Show HUD Message',
};

const KEY_OPTIONS = ['KeyE', 'KeyF', 'KeyL', 'KeyQ', 'KeyR', 'Space'];

export function ForgeLogicView({ project, onUpdateProject }: ForgeLogicViewProps) {
  const addRule = () => {
    const firstLight = project.entities.find((e) => e.kind === 'light');
    const rule: LogicRule = {
      id: makeUid('rule'),
      name: `Rule ${project.logicRules.length + 1}`,
      enabled: true,
      trigger: 'on_key_press',
      triggerParam: 'KeyE',
      action: firstLight ? 'toggle_light' : 'show_message',
      targetEntityId: firstLight ? firstLight.id : '',
      actionValue: firstLight ? 'toggle' : 'Triggered custom logic!',
    };
    onUpdateProject({ logicRules: [...project.logicRules, rule] });
  };

  const updateRule = (id: string, patch: Partial<LogicRule>) => {
    onUpdateProject({
      logicRules: project.logicRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const deleteRule = (id: string) => {
    onUpdateProject({
      logicRules: project.logicRules.filter((r) => r.id !== id),
    });
  };

  const lights = project.entities.filter((e) => e.kind === 'light');
  const cameras = project.entities.filter((e) => e.kind === 'camera');
  const collectibles = project.entities.filter((e) => e.kind === 'prop' && e.collectible);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111827] tracking-tight">
            Visual Game Logic
          </h1>
          <p className="text-sm text-[#5B6472] mt-1">
            Wire gameplay triggers directly to scene entities, lights, cameras, materials, and scoring. Every rule executes live during Play Mode and exports to{' '}
            <span className="font-code text-xs text-[#111827]">src/logic.rs</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={addRule}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Logic Rule</span>
        </button>
      </div>

      {project.logicRules.length === 0 ? (
        <div className="rounded-xl bg-white border border-[#E2E5EA] p-12 text-center">
          <p className="text-sm font-medium text-[#111827]">No game logic rules yet.</p>
          <p className="text-xs text-[#5B6472] mt-1">
            Add a rule to trigger lights, switch cameras, swap materials, or reward pickups in Play Mode.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {project.logicRules.map((rule) => (
            <div
              key={rule.id}
              className={`rounded-xl bg-white border p-5 space-y-4 ${
                rule.enabled ? 'border-[#D8DCE3]' : 'border-[#E5E7EB] opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ECEEF2]">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                    className="w-4 h-4 accent-[#2563EB] cursor-pointer"
                  />
                  <input
                    type="text"
                    value={rule.name}
                    onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                    className="font-display text-lg font-semibold text-[#111827] bg-transparent border-b border-transparent focus:border-[#2563EB] focus:outline-none w-full max-w-md"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => deleteRule(rule.id)}
                  aria-label={`Delete ${rule.name}`}
                  className="p-1.5 rounded-md text-[#5B6472] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-center">
                {/* Trigger */}
                <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-4 space-y-3">
                  <div className="text-[11px] font-semibold text-[#2563EB]">01. Trigger</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-xs text-[#5B6472]">Event</span>
                      <select
                        value={rule.trigger}
                        onChange={(e) => {
                          const nextTrigger = e.target.value as LogicTrigger;
                          updateRule(rule.id, {
                            trigger: nextTrigger,
                            triggerParam:
                              nextTrigger === 'on_key_press'
                                ? 'KeyE'
                                : nextTrigger === 'on_collect'
                                  ? collectibles[0]?.id ?? ''
                                  : nextTrigger === 'on_entity_click'
                                    ? project.entities[0]?.id ?? ''
                                    : 'start',
                          });
                        }}
                        className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                      >
                        {(Object.keys(TRIGGER_LABELS) as LogicTrigger[]).map((k) => (
                          <option key={k} value={k}>
                            {TRIGGER_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs text-[#5B6472]">Parameter</span>
                      {rule.trigger === 'on_key_press' && (
                        <select
                          value={rule.triggerParam}
                          onChange={(e) => updateRule(rule.id, { triggerParam: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs font-code"
                        >
                          {KEY_OPTIONS.map((k) => (
                            <option key={k} value={k}>
                              {k}
                            </option>
                          ))}
                        </select>
                      )}
                      {rule.trigger === 'on_entity_click' && (
                        <select
                          value={rule.triggerParam}
                          onChange={(e) => updateRule(rule.id, { triggerParam: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                        >
                          {project.entities.map((ent) => (
                            <option key={ent.id} value={ent.id}>
                              {ent.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {rule.trigger === 'on_collect' && (
                        <select
                          value={rule.triggerParam}
                          onChange={(e) => updateRule(rule.id, { triggerParam: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                        >
                          <option value="">Any Collectible</option>
                          {collectibles.map((ent) => (
                            <option key={ent.id} value={ent.id}>
                              {ent.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {rule.trigger === 'on_play_start' && (
                        <input
                          type="text"
                          disabled
                          value="Session Start"
                          className="w-full px-2.5 py-2 rounded-md bg-[#ECEEF2] border border-[#D8DCE3] text-xs text-[#6B7280]"
                        />
                      )}
                    </label>
                  </div>
                </div>

                <div className="hidden lg:flex items-center justify-center w-10 h-10 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]">
                  <ArrowRight className="w-4 h-4" />
                </div>

                {/* Action */}
                <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-4 space-y-3">
                  <div className="text-[11px] font-semibold text-[#111827]">02. Action</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-xs text-[#5B6472]">Operation</span>
                      <select
                        value={rule.action}
                        onChange={(e) => {
                          const nextAction = e.target.value as LogicAction;
                          updateRule(rule.id, {
                            action: nextAction,
                            targetEntityId:
                              nextAction === 'toggle_light'
                                ? lights[0]?.id ?? ''
                                : nextAction === 'switch_camera'
                                  ? cameras[0]?.id ?? ''
                                  : project.entities[0]?.id ?? '',
                            actionValue:
                              nextAction === 'set_material'
                                ? project.materials[0]?.id ?? ''
                                : nextAction === 'add_score'
                                  ? '50'
                                  : nextAction === 'show_message'
                                    ? 'Event triggered!'
                                    : 'toggle',
                          });
                        }}
                        className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                      >
                        {(Object.keys(ACTION_LABELS) as LogicAction[]).map((k) => (
                          <option key={k} value={k}>
                            {ACTION_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs text-[#5B6472]">Target / Value</span>
                      {rule.action === 'toggle_light' && (
                        <select
                          value={rule.targetEntityId}
                          onChange={(e) => updateRule(rule.id, { targetEntityId: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                        >
                          {lights.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {rule.action === 'switch_camera' && (
                        <select
                          value={rule.targetEntityId}
                          onChange={(e) => updateRule(rule.id, { targetEntityId: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                        >
                          {cameras.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {(rule.action === 'destroy_entity' ||
                        rule.action === 'toggle_visibility' ||
                        rule.action === 'move_entity_up' ||
                        rule.action === 'set_material') && (
                        <select
                          value={rule.targetEntityId}
                          onChange={(e) => updateRule(rule.id, { targetEntityId: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                        >
                          {project.entities.map((ent) => (
                            <option key={ent.id} value={ent.id}>
                              {ent.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {rule.action === 'add_score' && (
                        <input
                          type="number"
                          value={rule.actionValue}
                          onChange={(e) => updateRule(rule.id, { actionValue: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs font-code"
                        />
                      )}
                      {rule.action === 'show_message' && (
                        <input
                          type="text"
                          value={rule.actionValue}
                          onChange={(e) => updateRule(rule.id, { actionValue: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                        />
                      )}
                    </label>
                  </div>

                  {rule.action === 'set_material' && (
                    <label className="space-y-1 block">
                      <span className="text-xs text-[#5B6472]">Material to Apply</span>
                      <select
                        value={rule.actionValue}
                        onChange={(e) => updateRule(rule.id, { actionValue: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-md bg-white border border-[#D8DCE3] text-xs"
                      >
                        {project.materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
