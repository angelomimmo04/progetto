import React, { useState } from "react";
import Header from "../components/Header";
import MonitorButtons from "../components/MonitorButtons";
import CreatePostForm from "../components/CreatePostForm";
import Feed from "../components/Feed";
import useGeolocation from "../components/hooks/useGeolocation";

export default function Home({ user }) {
  const [gpsZone, setGpsZone] = useState("Fuori dalle aree conosciute");
  const [manualZone, setManualZone] = useState("");

  const { coords, accuracy, status, startTracking, stopTracking } =
    useGeolocation((detectedZone) => {
      if (!manualZone) setGpsZone(detectedZone);
    });

  const currentLocation = manualZone || gpsZone;

  return (
    // wrapper centrale comune
    <div className="page">
      <Header
        coords={coords}
        accuracy={accuracy}
        zoneName={currentLocation}
        status={status}
      />

      <MonitorButtons
        startTracking={startTracking}
        stopTracking={stopTracking}
        currentLocation={currentLocation}
        setCurrentLocation={setManualZone}
      />

      <CreatePostForm user={user} currentLocation={currentLocation} />

      <Feed key={currentLocation} location={currentLocation} />
    </div>
  );
}
