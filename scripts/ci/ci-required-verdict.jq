# Input: array of workflow runs for one head sha. $self = id of the aggregate run (excluded).
# Output: "pending" (also when there is no other run at all, so an empty list times out and fails), "fail: <names>" or "pass". Only the newest run of each (workflow, event) counts, so a superseded cancelled run does not fail the head.
[ .[] | select(.id != $self and .path != ".github/workflows/ci-required.yml") ]
| group_by([.workflow_id, .event]) | map(max_by(.run_number))
| if length == 0 or any(.[]; .status != "completed") then "pending"
  else [ .[] | select(.conclusion != "success" and .conclusion != "skipped" and .conclusion != "neutral") | "\(.name)=\(.conclusion)" ]
    | if length == 0 then "pass" else "fail: " + join(", ") end
  end
