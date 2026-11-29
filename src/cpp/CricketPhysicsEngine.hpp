/**
 * CricketPhysicsEngine.hpp
 * High-Performance C++20 Physics & Vector Math Subsystem
 *
 * Simulates ball aerodynamics, turf restitution, spin deflection,
 * bat-ball collision impulse, and stump shattering dynamics.
 */

#ifndef CRICKET_PHYSICS_ENGINE_HPP
#define CRICKET_PHYSICS_ENGINE_HPP

#include <cmath>
#include <vector>
#include <string>

namespace SchoolLifePhysics {

struct Vector2D {
    double x;
    double y;

    Vector2D() : x(0.0), y(0.0) {}
    Vector2D(double _x, double _y) : x(_x), y(_y) {}

    Vector2D operator+(const Vector2D& o) const { return Vector2D(x + o.x, y + o.y); }
    Vector2D operator-(const Vector2D& o) const { return Vector2D(x - o.x, y - o.y); }
    Vector2D operator*(double scalar) const { return Vector2D(x * scalar, y * scalar); }
    double length() const { return std::sqrt(x * x + y * y); }
};

enum class DeliveryType {
    YORKER,
    SLOT,
    GOOD_LENGTH,
    BOUNCER
};

enum class BowlingPace {
    FAST,
    MEDIUM,
    SPIN
};

struct BallState {
    Vector2D position;
    Vector2D velocity;
    bool hasBounced;
    bool isBowledOut;
    bool isHit;
};

struct CollisionResult {
    bool isContact;
    double timingOffsetMs;
    int runsAwarded;
    std::string outcomeDescription;
};

class CricketPhysicsEngine {
private:
    static constexpr double GRAVITY = 0.18;
    static constexpr double AIR_DRAG = 0.994;
    static constexpr double TURF_Y_LEVEL = 232.0;
    static constexpr double STUMP_X_POS = 125.0;

public:
    CricketPhysicsEngine();

    // Step physics forward by delta time
    static void updateBallTrajectory(BallState& ball, DeliveryType delivery, BowlingPace pace);

    // Compute restitution bounce damping & spin deviation
    static void resolvePitchBounce(BallState& ball, DeliveryType delivery, BowlingPace pace);

    // Calculate bat swing contact window and exit velocity
    static CollisionResult resolveBatImpact(const BallState& ball, double swingProgress, int batsmanPower);

    // Calculate stump shattering impulse velocities for flying bails
    static std::vector<Vector2D> computeStumpSplinterImpulse(double ballVelocity);
};

} // namespace SchoolLifePhysics

#endif // CRICKET_PHYSICS_ENGINE_HPP
