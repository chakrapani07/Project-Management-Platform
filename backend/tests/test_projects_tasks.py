# backend\tests\test_projects_tasks.py
def create_project(client, headers, name="Alpha Project"):
    response = client.post("/api/projects", json={"name": name}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()["data"]["id"]


def create_task(client, headers, project_id, **overrides):
    payload = {"title": "Task", "description": "Details"}
    payload.update(overrides)
    return client.post(f"/api/projects/{project_id}/tasks", json=payload, headers=headers)


def test_non_member_cannot_view_project(client, make_user):
    owner, _ = make_user("owner@example.com")
    outsider, _ = make_user("outsider@example.com")
    project_id = create_project(client, owner)
    response = client.get(f"/api/projects/{project_id}", headers=outsider)
    assert response.status_code == 403
    assert response.json()["code"] == "POLICY_DENIED"
    listing = client.get("/api/projects", headers=outsider)
    assert listing.json()["data"]["items"] == []


def test_owner_manages_members(client, make_user):
    owner, _ = make_user("owner@example.com")
    bob, bob_id = make_user("bob@example.com")
    project_id = create_project(client, owner)
    denied = client.post(f"/api/projects/{project_id}/members", json={"email": "bob@example.com"}, headers=bob)
    assert denied.status_code == 403
    added = client.post(
        f"/api/projects/{project_id}/members", json={"email": "bob@example.com"}, headers=owner
    )
    assert added.status_code == 201
    duplicate = client.post(
        f"/api/projects/{project_id}/members", json={"user_id": bob_id}, headers=owner
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "ALREADY_MEMBER"
    assert client.get(f"/api/projects/{project_id}", headers=bob).status_code == 200


def test_assignee_must_be_member(client, make_user):
    owner, _ = make_user("owner@example.com")
    _, bob_id = make_user("bob@example.com")
    project_id = create_project(client, owner)
    response = create_task(client, owner, project_id, assignee_id=bob_id)
    assert response.status_code == 422
    assert response.json()["code"] == "ASSIGNEE_NOT_MEMBER"


def test_completion_rules(client, make_user):
    owner, owner_id = make_user("owner@example.com")
    project_id = create_project(client, owner)
    task_id = create_task(client, owner, project_id).json()["data"]["id"]
    blocked = client.patch(f"/api/tasks/{task_id}", json={"status": "Completed"}, headers=owner)
    assert blocked.status_code == 422
    assert blocked.json()["code"] == "POLICY_VIOLATION"
    done = client.patch(
        f"/api/tasks/{task_id}", json={"status": "Completed", "assignee_id": owner_id}, headers=owner
    )
    assert done.status_code == 200
    assert done.json()["data"]["status"] == "Completed"


def test_delete_rules(client, make_user):
    owner, owner_id = make_user("owner@example.com")
    bob, _ = make_user("bob@example.com")
    project_id = create_project(client, owner)
    client.post(f"/api/projects/{project_id}/members", json={"email": "bob@example.com"}, headers=owner)
    bob_task = create_task(client, bob, project_id).json()["data"]["id"]
    assert client.delete(f"/api/tasks/{bob_task}", headers=bob).status_code == 403
    assert client.delete(f"/api/tasks/{bob_task}", headers=owner).status_code == 200
    done_task = create_task(client, owner, project_id).json()["data"]["id"]
    client.patch(
        f"/api/tasks/{done_task}", json={"status": "Completed", "assignee_id": owner_id}, headers=owner
    )
    assert client.delete(f"/api/tasks/{done_task}", headers=owner).status_code == 403


def test_removing_member_unassigns_open_tasks(client, make_user):
    owner, _ = make_user("owner@example.com")
    _, bob_id = make_user("bob@example.com")
    project_id = create_project(client, owner)
    client.post(f"/api/projects/{project_id}/members", json={"user_id": bob_id}, headers=owner)
    task_id = create_task(client, owner, project_id, assignee_id=bob_id).json()["data"]["id"]
    removed = client.delete(f"/api/projects/{project_id}/members/{bob_id}", headers=owner)
    assert removed.status_code == 200
    assert removed.json()["data"]["unassigned_tasks"] == 1
    task = client.get(f"/api/tasks/{task_id}", headers=owner).json()["data"]
    assert task["assignee"] is None


def test_task_search_and_dashboard(client, make_user):
    owner, _ = make_user("owner@example.com")
    project_id = create_project(client, owner)
    create_task(client, owner, project_id, title="Write report", priority="High")
    create_task(client, owner, project_id, title="Fix bug")
    found = client.get("/api/tasks", params={"search": "report"}, headers=owner)
    assert found.status_code == 200
    assert found.json()["data"]["total"] == 1
    stats = client.get("/api/dashboard/stats", headers=owner).json()["data"]
    assert stats["total_projects"] == 1
    assert stats["total_tasks"] == 2
    assert stats["todo_tasks"] == 2


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"