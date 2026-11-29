package com.sunrisehigh.arena;

import java.util.Collections;
import java.util.EnumMap;
import java.util.Map;

/**
 * Real-time Shadow Fight + Pokemon + Dragon Ball Z combat physics & elemental move engine.
 * Computes dynamic directional movement, jump dodge windows, guard parry mitigation,
 * and elemental damage scaling across 2D and 3D arenas.
 */
public class ShadowCombatEngine {

    public enum MoveId {
        PUNCH,
        KICK,
        EARTH_POWER,
        THUNDER,
        CLOSE_COMBAT,
        KAMEHAMEHA,
        AURA_SPEAR,
        SHADOW_STRIKE,
        SHADOW_SNEAK,
        LASER_VISION,
        BODY_SLAM,
        ROLLOUT,
        SEISMIC_TOSS,
        TELEPORT,
        PSYCHIC,
        VOID_RIFT,
        PHANTOM_CLONE,
        ECLIPSE_BEAM,
        PRISM_HEAL,
        AURORA_RAY,
        FROST_NOVA,
        STARFALL_RAIN,
        MAGMA_GEYSER,
        CRIMSON_SPIRIT_BOMB,
        FLAME_CYCLONE,
        CYBER_EMP,
        PLASMA_RAILGUN,
        GRAVITY_CRUSH,
        CRYSTAL_AEGIS,
        METEOR_QUAKER,
        TEMPEST_GALE,
        SPIRIT_DRAGON,
        AURA_CHARGE
    }

    public enum ElementType {
        PHYSICAL, GROUND, ELECTRIC, FIGHTING, KI, SHADOW, LASER, NORMAL, ROCK, PSYCHIC, FIRE, ICE, LIGHT, WIND, AURA
    }

    public static final class MoveSpec {
        public final MoveId id;
        public final ElementType element;
        public final int kiCost;
        public final int baseDamage;
        public final double rangePx;
        public final double knockbackImpulse;

        public MoveSpec(MoveId id, ElementType element, int kiCost, int baseDamage, double rangePx, double knockbackImpulse) {
            this.id = id;
            this.element = element;
            this.kiCost = kiCost;
            this.baseDamage = baseDamage;
            this.rangePx = rangePx;
            this.knockbackImpulse = knockbackImpulse;
        }
    }

    public static final class FighterBody {
        public String id;
        public double x;
        public double y;
        public double vx;
        public double vy;
        public int facing; // 1 or -1
        public int hp;
        public int maxHp;
        public int ki;
        public boolean blocking;
        public double bodyScale = 1.0; // 0.86 slim, 1.0 athletic, 1.38 heavy
        public double stealthSeconds = 0.0; // up to 30.0s Shadow Sneak cloak
        public double attackBuff = 1.0;
        public int comboCount = 0;

        public FighterBody(String id, double x, int facing, int maxHp) {
            this.id = id;
            this.x = x;
            this.facing = facing;
            this.hp = maxHp;
            this.maxHp = maxHp;
            this.ki = 60;
        }
    }

    private final Map<MoveId, MoveSpec> moveRegistry;

    public ShadowCombatEngine() {
        Map<MoveId, MoveSpec> reg = new EnumMap<>(MoveId.class);
        reg.put(MoveId.PUNCH, new MoveSpec(MoveId.PUNCH, ElementType.PHYSICAL, 0, 18, 115.0, 24.0));
        reg.put(MoveId.KICK, new MoveSpec(MoveId.KICK, ElementType.FIGHTING, 0, 26, 132.0, 42.0));
        reg.put(MoveId.EARTH_POWER, new MoveSpec(MoveId.EARTH_POWER, ElementType.GROUND, 30, 34, 270.0, 55.0));
        reg.put(MoveId.THUNDER, new MoveSpec(MoveId.THUNDER, ElementType.ELECTRIC, 35, 38, 340.0, 48.0));
        reg.put(MoveId.CLOSE_COMBAT, new MoveSpec(MoveId.CLOSE_COMBAT, ElementType.FIGHTING, 30, 40, 165.0, 62.0));
        reg.put(MoveId.KAMEHAMEHA, new MoveSpec(MoveId.KAMEHAMEHA, ElementType.KI, 45, 48, 620.0, 72.0));
        reg.put(MoveId.AURA_SPEAR, new MoveSpec(MoveId.AURA_SPEAR, ElementType.AURA, 45, 50, 620.0, 76.0));
        reg.put(MoveId.SHADOW_STRIKE, new MoveSpec(MoveId.SHADOW_STRIKE, ElementType.SHADOW, 25, 32, 185.0, 45.0));
        reg.put(MoveId.SHADOW_SNEAK, new MoveSpec(MoveId.SHADOW_SNEAK, ElementType.SHADOW, 25, 28, 220.0, 40.0));
        reg.put(MoveId.LASER_VISION, new MoveSpec(MoveId.LASER_VISION, ElementType.LASER, 30, 36, 590.0, 50.0));
        reg.put(MoveId.BODY_SLAM, new MoveSpec(MoveId.BODY_SLAM, ElementType.NORMAL, 28, 36, 200.0, 66.0));
        reg.put(MoveId.ROLLOUT, new MoveSpec(MoveId.ROLLOUT, ElementType.ROCK, 25, 34, 360.0, 58.0));
        reg.put(MoveId.SEISMIC_TOSS, new MoveSpec(MoveId.SEISMIC_TOSS, ElementType.FIGHTING, 40, 46, 175.0, 74.0));
        reg.put(MoveId.TELEPORT, new MoveSpec(MoveId.TELEPORT, ElementType.PSYCHIC, 15, 18, 640.0, 22.0));
        reg.put(MoveId.PSYCHIC, new MoveSpec(MoveId.PSYCHIC, ElementType.PSYCHIC, 40, 56, 560.0, 68.0));
        reg.put(MoveId.VOID_RIFT, new MoveSpec(MoveId.VOID_RIFT, ElementType.SHADOW, 35, 42, 360.0, 48.0));
        reg.put(MoveId.PHANTOM_CLONE, new MoveSpec(MoveId.PHANTOM_CLONE, ElementType.SHADOW, 30, 36, 280.0, 44.0));
        reg.put(MoveId.ECLIPSE_BEAM, new MoveSpec(MoveId.ECLIPSE_BEAM, ElementType.SHADOW, 45, 50, 620.0, 65.0));
        reg.put(MoveId.PRISM_HEAL, new MoveSpec(MoveId.PRISM_HEAL, ElementType.LIGHT, 30, 26, 260.0, 38.0));
        reg.put(MoveId.AURORA_RAY, new MoveSpec(MoveId.AURORA_RAY, ElementType.LIGHT, 35, 40, 600.0, 46.0));
        reg.put(MoveId.FROST_NOVA, new MoveSpec(MoveId.FROST_NOVA, ElementType.ICE, 30, 35, 290.0, 44.0));
        reg.put(MoveId.STARFALL_RAIN, new MoveSpec(MoveId.STARFALL_RAIN, ElementType.LIGHT, 45, 48, 460.0, 56.0));
        reg.put(MoveId.MAGMA_GEYSER, new MoveSpec(MoveId.MAGMA_GEYSER, ElementType.FIRE, 30, 38, 280.0, 52.0));
        reg.put(MoveId.CRIMSON_SPIRIT_BOMB, new MoveSpec(MoveId.CRIMSON_SPIRIT_BOMB, ElementType.FIRE, 40, 46, 520.0, 64.0));
        reg.put(MoveId.FLAME_CYCLONE, new MoveSpec(MoveId.FLAME_CYCLONE, ElementType.FIRE, 35, 40, 250.0, 54.0));
        reg.put(MoveId.CYBER_EMP, new MoveSpec(MoveId.CYBER_EMP, ElementType.ELECTRIC, 30, 34, 340.0, 45.0));
        reg.put(MoveId.PLASMA_RAILGUN, new MoveSpec(MoveId.PLASMA_RAILGUN, ElementType.ELECTRIC, 45, 52, 620.0, 68.0));
        reg.put(MoveId.GRAVITY_CRUSH, new MoveSpec(MoveId.GRAVITY_CRUSH, ElementType.PSYCHIC, 35, 42, 340.0, 60.0));
        reg.put(MoveId.CRYSTAL_AEGIS, new MoveSpec(MoveId.CRYSTAL_AEGIS, ElementType.ROCK, 25, 30, 240.0, 50.0));
        reg.put(MoveId.METEOR_QUAKER, new MoveSpec(MoveId.METEOR_QUAKER, ElementType.ROCK, 45, 50, 480.0, 68.0));
        reg.put(MoveId.TEMPEST_GALE, new MoveSpec(MoveId.TEMPEST_GALE, ElementType.WIND, 30, 36, 420.0, 56.0));
        reg.put(MoveId.SPIRIT_DRAGON, new MoveSpec(MoveId.SPIRIT_DRAGON, ElementType.KI, 40, 48, 590.0, 66.0));
        reg.put(MoveId.AURA_CHARGE, new MoveSpec(MoveId.AURA_CHARGE, ElementType.AURA, 0, 0, 0.0, 0.0));
        this.moveRegistry = Collections.unmodifiableMap(reg);
    }

    public void stepPhysics(FighterBody body, double dtSeconds) {
        body.x = Math.max(45.0, Math.min(815.0, body.x + body.vx * dtSeconds));
        body.y += body.vy * dtSeconds;
        if (body.y > 0.0) {
            body.vy -= 1420.0 * dtSeconds;
            if (body.y <= 0.0) {
                body.y = 0.0;
                body.vy = 0.0;
            }
        }
        if (body.stealthSeconds > 0.0) {
            body.stealthSeconds = Math.max(0.0, body.stealthSeconds - dtSeconds);
        }
    }

    public int executeMove(FighterBody attacker, FighterBody defender, MoveId moveId, int bonusAttackPower) {
        MoveSpec spec = moveRegistry.get(moveId);
        if (spec == null || attacker.hp <= 0 || defender.hp <= 0) return 0;

        if (moveId == MoveId.AURA_CHARGE) {
            attacker.ki = Math.min(100, attacker.ki + 45);
            attacker.attackBuff = 1.35;
            return 0;
        }

        if (attacker.ki < spec.kiCost) return -1;
        attacker.ki -= spec.kiCost;

        if (moveId == MoveId.SHADOW_SNEAK) {
            attacker.stealthSeconds = 45.0; // First 30s unseen under shadow + 15s Shadow Cloak
        }

        double dist = Math.abs(attacker.x - defender.x);
        if (dist > spec.rangePx) return 0;

        if (moveId == MoveId.EARTH_POWER && defender.y >= 36.0) {
            return 0;
        }

        // Stealth Cloak evasion check (55% dodge while defender is cloaked)
        if (defender.stealthSeconds > 0.0 && Math.random() < 0.55) {
            return 0;
        }

        boolean isHeavyMove = moveId == MoveId.BODY_SLAM || moveId == MoveId.ROLLOUT || moveId == MoveId.SEISMIC_TOSS;
        double heavyMultiplier = (isHeavyMove && attacker.bodyScale >= 1.2) ? 1.35 : 1.0;
        double ambushMultiplier = attacker.stealthSeconds > 0.0 ? 1.5 : 1.0;

        double scaled = spec.baseDamage * attacker.attackBuff * heavyMultiplier * ambushMultiplier
                + Math.max(0, bonusAttackPower - 25) * 0.35;
        int finalDamage = defender.blocking ? Math.max(3, (int) Math.round(scaled * 0.20)) : (int) Math.round(scaled);

        defender.hp = Math.max(0, defender.hp - finalDamage);
        defender.vx += attacker.facing * (defender.blocking ? spec.knockbackImpulse * 0.35 : spec.knockbackImpulse * 2.1);

        if (!defender.blocking) {
            attacker.comboCount++;
            attacker.ki = Math.min(100, attacker.ki + 10);
        } else {
            defender.ki = Math.min(100, defender.ki + 8);
        }

        attacker.attackBuff = 1.0;
        return finalDamage;
    }

    public Map<MoveId, MoveSpec> getMoveRegistry() {
        return moveRegistry;
    }
}
