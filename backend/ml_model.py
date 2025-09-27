import numpy as np
from sklearn.ensemble import RandomForestRegressor

class GrowthRF:
    def __init__(self):
        self.model = RandomForestRegressor(n_estimators=120, random_state=42)
        self.is_trained = False

    def _synth_data(self, n=6000):
        temp = np.random.uniform(-40, 40, n)
        light = np.random.uniform(4, 20, n)
        press = np.random.uniform(0, 101, n)
        co2 = np.random.uniform(0, 1000000, n)
        ph = np.random.uniform(4.0, 8.5, n)
        wat = np.random.uniform(0.1, 12.0, n)
        grav = np.random.uniform(0.16, 1.0, n)
        rad = np.random.uniform(0, 500, n)
        X = np.vstack([temp, light, press, co2, ph, wat, grav, rad]).T
        y = (
            np.exp(-((temp-20)/15)**2) *
            np.exp(-((light-14)/4)**2) *
            np.exp(-((press-101)/40)**2) *
            np.exp(-((co2-1200)/800)**2) *
            np.exp(-((ph-6.5)/1.0)**2) *
            np.exp(-((wat-5.0)/3.0)**2) *
            (0.9 + 0.2*grav) *
            np.exp(-0.002*rad)
        )
        y = 0.6 + 0.6 * (y / (y.max() + 1e-9))
        return X, y

    def train(self):
        X, y = self._synth_data()
        self.model.fit(X, y)
        self.is_trained = True

    def predict_mult(self, feats):
        if not self.is_trained:
            self.train()
        X = np.array(feats).reshape(1, -1)
        return float(self.model.predict(X)[0])

rf_singleton = GrowthRF()
