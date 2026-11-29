#pragma once

namespace SunriseArenaPhysics {

struct FighterHitbox {
    double x;
    double y;
    double halfWidth;
    double height;
};

struct BeamClashState {
    double playerPower;
    double enemyPower;
    double clashPosition; // -1.0 (enemy wins) to +1.0 (player wins)
};

class RealTimeHitboxPhysics {
public:
    static bool checkAABBOverlap(const FighterHitbox& a, const FighterHitbox& b);
    static double computeKnockbackVelocity(double baseImpulse, bool isBlocking, double weightFactor);
    static BeamClashState solveBeamClashStep(BeamClashState state, double playerKiTap, double enemyKiTap, double dt);
};

} // namespace SunriseArenaPhysics
