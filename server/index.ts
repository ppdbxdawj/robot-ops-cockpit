import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { buildDashboardSnapshot, createInitialState, getDispatchAdvice, robotSoftwareContext, simulateTick } from './seed';

const PORT = 3001;
let state = createInitialState();

function sendJson(response: ServerResponse, statusCode: number, data: unknown) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  response.end(JSON.stringify(data));
}

function notFound(response: ServerResponse, message = 'Not found') {
  sendJson(response, 404, { message });
}

function getPath(request: IncomingMessage) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? `localhost:${PORT}`}`);
  return url.pathname;
}

function handleGet(pathname: string, response: ServerResponse) {
  if (pathname === '/api/health') {
    sendJson(response, 200, { ok: true, service: 'robot-ops-cockpit-local' });
    return;
  }

  if (pathname === '/api/robot-software-context') {
    sendJson(response, 200, robotSoftwareContext);
    return;
  }

  if (pathname === '/api/dashboard') {
    sendJson(response, 200, buildDashboardSnapshot(state));
    return;
  }

  if (pathname === '/api/robots') {
    sendJson(response, 200, state.robots);
    return;
  }

  const robotMatch = pathname.match(/^\/api\/robots\/([^/]+)$/);
  if (robotMatch) {
    const robot = state.robots.find((item) => item.id === decodeURIComponent(robotMatch[1]));
    if (!robot) return notFound(response, 'Robot not found');
    sendJson(response, 200, robot);
    return;
  }

  if (pathname === '/api/alerts') {
    sendJson(response, 200, state.alerts);
    return;
  }

  const alertMatch = pathname.match(/^\/api\/alerts\/([^/]+)$/);
  if (alertMatch) {
    const alert = state.alerts.find((item) => item.id === decodeURIComponent(alertMatch[1]));
    if (!alert) return notFound(response, 'Alert not found');
    sendJson(response, 200, alert);
    return;
  }

  notFound(response);
}

function handlePost(pathname: string, response: ServerResponse) {
  const ackMatch = pathname.match(/^\/api\/alerts\/([^/]+)\/ack$/);
  if (ackMatch) {
    const alert = state.alerts.find((item) => item.id === decodeURIComponent(ackMatch[1]));
    if (!alert) return notFound(response, 'Alert not found');
    if (!alert.acknowledged) {
      alert.acknowledged = true;
      alert.acknowledgedAt = new Date().toISOString();
    }
    sendJson(response, 200, alert);
    return;
  }

  const adviceMatch = pathname.match(/^\/api\/robots\/([^/]+)\/dispatch-advice$/);
  if (adviceMatch) {
    const robot = state.robots.find((item) => item.id === decodeURIComponent(adviceMatch[1]));
    if (!robot) return notFound(response, 'Robot not found');
    sendJson(response, 200, { robotId: robot.id, advice: getDispatchAdvice(robot) });
    return;
  }

  if (pathname === '/api/simulate/tick') {
    simulateTick(state);
    sendJson(response, 200, buildDashboardSnapshot(state));
    return;
  }

  if (pathname === '/api/reset') {
    state = createInitialState();
    sendJson(response, 200, buildDashboardSnapshot(state));
    return;
  }

  notFound(response);
}

const server = createServer((request, response) => {
  try {
    if (request.method === 'OPTIONS') {
      sendJson(response, 200, { ok: true });
      return;
    }

    const pathname = getPath(request);
    if (request.method === 'GET') {
      handleGet(pathname, response);
      return;
    }

    if (request.method === 'POST') {
      handlePost(pathname, response);
      return;
    }

    sendJson(response, 405, { message: 'Method not allowed' });
  } catch (error) {
    sendJson(response, 500, { message: error instanceof Error ? error.message : 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`RobotOps local server listening on http://localhost:${PORT}`);
});
