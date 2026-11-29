#include "RealTimeHitboxPhysics.hpp"
#include <algorithm>
#include <cmath>

namespace SunriseArenaPhysics {

bool RealTimeHitboxPhysics::checkAABBOverlap(const FighterHitbox& a, const FighterHitbox& b) {
    bool overlapX = std::abs(a.x - b.x) <= (a.halfWidth + b.halfWidth);
    bool overlapY = (a.y < b.y + b.height) && (a.y + a.height > b.y);
    return overlapX && overlapY;
}

double RealTimeHitboxPhysics::computeKnockbackVelocity(double baseImpulse, bool isBlocking, double weightFactor) {
    double mitigation = isBlocking ? 0.35 : 1.0;
    double safeWeight = std::max(0.5, weightFactor);
    return (baseImpulse * mitigation) / safeWeight;
}

BeamClashState RealTimeHitboxPhysics::solveBeamClashStep(BeamClashState state, double playerKiTap, double enemyKiTap, double dt) {
    state.playerPower += playerKiTap * dt * 12.5;
    state.enemyPower += enemyKiTap * dt * 12.5;
    double diff = (state.playerPower - state.enemyPower) * 0.045;
    state.clashPosition = std::max(-1.0, std::min(1.0, state.clashPosition + diff * dt));
    return state;
}

} // namespace SunriseArenaPhysics
