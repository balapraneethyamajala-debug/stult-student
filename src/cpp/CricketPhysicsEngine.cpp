/**
 * CricketPhysicsEngine.cpp
 * Implementation of high-precision ball trajectory and collision dynamics.
 */

#include "CricketPhysicsEngine.hpp"
#include <random>

namespace SchoolLifePhysics {

void CricketPhysicsEngine::updateBallTrajectory(BallState& ball, DeliveryType delivery, BowlingPace pace) {
    if (ball.isBowledOut) return;

    // Apply linear air drag and gravitational acceleration
    ball.velocity.x *= AIR_DRAG;
    ball.velocity.y += GRAVITY;

    // Step positions forward
    ball.position = ball.position + ball.velocity;

    // Check pitch collision zone (between bowling crease and batsman crease)
    if (!ball.hasBounced && ball.position.y >= TURF_Y_LEVEL && ball.position.x <= 350.0 && ball.position.x >= 140.0) {
        resolvePitchBounce(ball, delivery, pace);
    }

    // Check stump collision (clean bowled)
    if (ball.position.x <= STUMP_X_POS + 10.0 && !ball.isHit) {
        if (ball.position.y >= 204.0 && ball.position.y <= 236.0) {
            ball.isBowledOut = true;
        }
    }
}

void CricketPhysicsEngine::resolvePitchBounce(BallState& ball, DeliveryType delivery, BowlingPace pace) {
    ball.hasBounced = true;
    ball.position.y = TURF_Y_LEVEL;

    // Coefficient of restitution depending on pitch length
    double restitution = -0.55;
    if (delivery == DeliveryType::BOUNCER) {
        restitution = -0.85; // High steep rebound
    } else if (delivery == DeliveryType::YORKER) {
        restitution = -0.15; // Skidding low trajectory
    }

    ball.velocity.y = ball.velocity.y * restitution;

    // Spin magnus deflection
    if (pace == BowlingPace::SPIN) {
        // Random drift deviation on seam bite
        ball.velocity.y += ((rand() % 100) / 100.0 - 0.5) * 1.5;
    }
}

CollisionResult CricketPhysicsEngine::resolveBatImpact(const BallState& ball, double swingProgress, int batsmanPower) {
    CollisionResult result;
    result.isContact = false;
    result.runsAwarded = 0;

    // Hitting window is between ballX 120 and 180
    if (ball.position.x >= 120.0 && ball.position.x <= 180.0) {
        result.isContact = true;
        double sweetSpotDist = std::abs(ball.position.x - 148.0);

        if (sweetSpotDist < 12.0 && batsmanPower >= 40) {
            result.runsAwarded = 6;
            result.outcomeDescription = "MASSIVE SIX! Clean strike right off the middle of the English Willow blade!";
        } else if (sweetSpotDist < 25.0) {
            result.runsAwarded = 4;
            result.outcomeDescription = "FOUR RUNS! Pierced the cover field with superb bat speed!";
        } else {
            result.runsAwarded = (batsmanPower > 30) ? 2 : 1;
            result.outcomeDescription = "Quick single rotated down to mid-wicket!";
        }
    } else if (ball.position.x > 180.0) {
        result.outcomeDescription = "EARLY SWING! The bat swung before the ball arrived!";
    } else {
        result.outcomeDescription = "LATE SWING! Ball passed the hitting slot!";
    }

    return result;
}

std::vector<Vector2D> CricketPhysicsEngine::computeStumpSplinterImpulse(double ballVelocity) {
    std::vector<Vector2D> bailsImpulse;
    // Bail 1 flying leftward and upward
    bailsImpulse.emplace_back(-2.5 * std::abs(ballVelocity * 0.3), -5.8);
    // Bail 2 flying rightward and upward
    bailsImpulse.emplace_back(1.8 * std::abs(ballVelocity * 0.3), -6.4);
    return bailsImpulse;
}

} // namespace SchoolLifePhysics
