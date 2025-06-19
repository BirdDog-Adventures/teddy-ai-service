import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';

describe('Kubernetes Monitoring YAML', () => {
  let monitoringYamlContent: string;
  let parsedDocuments: any[];

  beforeAll(() => {
    const yamlPath = path.join(__dirname, '../../kubernetes/development/monitoring.yaml');
    monitoringYamlContent = fs.readFileSync(yamlPath, 'utf8');
    parsedDocuments = yaml.loadAll(monitoringYamlContent) as any[];
  });

  it('should have valid YAML structure', () => {
    expect(parsedDocuments.length).toBeGreaterThan(0);
    parsedDocuments.forEach(doc => {
      expect(doc).toHaveProperty('apiVersion');
      expect(doc).toHaveProperty('kind');
      expect(doc).toHaveProperty('metadata');
    });
  });

  it('should include necessary Kubernetes resources', () => {
    const kinds = parsedDocuments.map(doc => doc.kind);
    
    // Check for required resource types
    expect(kinds).toContain('Namespace');
    expect(kinds).toContain('ConfigMap');
    expect(kinds).toContain('Deployment');
    expect(kinds).toContain('Service');
    expect(kinds).toContain('Secret');
  });

  it('should have Prometheus configuration', () => {
    const promConfigMap = parsedDocuments.find(
      doc => doc.kind === 'ConfigMap' && doc.metadata.name === 'prometheus-config'
    );
    
    expect(promConfigMap).toBeDefined();
    
    // Verify the object structure
    const configKeys = Object.keys(promConfigMap.data);
    expect(configKeys).toContain('prometheus.yml');
    expect(configKeys).toContain('alerts.yml');
    
    // Verify that the Prometheus config contains job configurations
    const promConfig = promConfigMap.data['prometheus.yml'];
    expect(promConfig).toContain('scrape_configs');
    expect(promConfig).toContain('job_name: \'api-gateway\'');
  });

  it('should have Grafana datasources configuration', () => {
    const datasourcesConfigMap = parsedDocuments.find(
      doc => doc.kind === 'ConfigMap' && doc.metadata.name === 'grafana-datasources'
    );
    
    expect(datasourcesConfigMap).toBeDefined();
    
    // Verify the object structure
    const configKeys = Object.keys(datasourcesConfigMap.data);
    expect(configKeys).toContain('datasources.yaml');
    
    // Check that Prometheus and Loki datasources are configured
    const datasourcesContent = datasourcesConfigMap.data['datasources.yaml'];
    expect(datasourcesContent).toContain('type: prometheus');
    expect(datasourcesContent).toContain('type: loki');
  });

  it('should have alerting rules', () => {
    const promConfigMap = parsedDocuments.find(
      doc => doc.kind === 'ConfigMap' && doc.metadata.name === 'prometheus-config'
    );
    
    const alertsContent = promConfigMap.data['alerts.yml'];
    
    // Verify alert rules existence
    expect(alertsContent).toContain('HighErrorRate');
    expect(alertsContent).toContain('SlowResponses');
    expect(alertsContent).toContain('CircuitBreakerOpen');
  });
});